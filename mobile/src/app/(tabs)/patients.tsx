import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, Alert, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';

export default function PatientsScreen() {
  const [patients, setPatients] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingPatientId, setEditingPatientId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  
  // Form
  const [name, setName] = useState('');
  const [ageGroup, setAgeGroup] = useState('15-59');
  const [gender, setGender] = useState('Female');
  const [address, setAddress] = useState('');
  const [abha, setAbha] = useState('');
  const [uniqueId, setUniqueId] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const getAssignedPincode = (u: any) => {
    const rawPin = u?.pincode ? String(u.pincode).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawPin)) return rawPin;
    const rawVillage = u?.village ? String(u.village).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawVillage)) return rawVillage;
    if (rawPin) return rawPin;
    return '600014';
  };

  const refreshUserPatients = (u: any) => {
    const assignedPin = getAssignedPincode(u);
    const queryPins = u?.village ? `${assignedPin},${u.village}` : assignedPin;
    fetchPatients(queryPins);
  };

  const loadData = async () => {
    try {
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        let userData = JSON.parse(userStr);
        try {
          const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/users/${userData.id}`);
          if (res.ok) {
            const fresh = await res.json();
            if (fresh?.user) {
              userData = fresh.user;
              await AsyncStorage.setItem('user', JSON.stringify(userData));
            }
          }
        } catch (e) {}

        setUser(userData);
        refreshUserPatients(userData);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPatients = async (pincode: string) => {
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/patients?pincode=${pincode}`);
      const data = await res.json();
      if (data.status === 'success') {
        setPatients(data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openAddModal = () => {
    setEditingPatientId(null);
    setName('');
    setAgeGroup('15-59');
    setGender('Female');
    setAddress('');
    setAbha('');
    setUniqueId(Math.floor(10000000000000 + Math.random() * 90000000000000).toString());
    setShowModal(true);
  };

  const openEditModal = (p: any) => {
    setEditingPatientId(p.id);
    setName(p.name || '');
    setAgeGroup(p.age_group || '15-59');
    setGender(p.gender || 'Female');
    setAddress(p.address || '');
    setAbha(p.abha_id || '');
    setUniqueId(p.unique_id || '');
    setShowModal(true);
  };

  const handleSavePatient = async () => {
    if (!user) return;
    if (!name.trim() || !address.trim()) {
      Alert.alert('Error', 'Name and address are required');
      return;
    }
    try {
      if (editingPatientId) {
        // Update existing patient
        const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/patients/${editingPatientId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: name.trim(),
            age_group: ageGroup,
            gender,
            address: address.trim(),
            abha_id: abha.trim() || null,
          }),
        });
        const data = await res.json();
        if (data.status === 'success') {
          Alert.alert('Success', 'Patient updated successfully!');
          setShowModal(false);
          refreshUserPatients(user);
        } else {
          Alert.alert('Error', data.detail || 'Could not update patient');
        }
      } else {
        // Create new patient
        const assignedPin = getAssignedPincode(user);
        const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/patients`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: name.trim(),
            age_group: ageGroup,
            gender,
            address: address.trim(),
            abha_id: abha.trim() || null,
            pincode: assignedPin,
            created_by: user.id,
            unique_id: uniqueId,
          }),
        });
        const data = await res.json();
        if (data.status === 'success') {
          Alert.alert('Success', 'Patient added successfully!');
          setShowModal(false);
          refreshUserPatients(user);
        } else {
          Alert.alert('Error', data.detail || 'Could not save patient');
        }
      }
    } catch (e) {
      Alert.alert('Error', 'Network error. Please try again.');
    }
  };

  const filteredPatients = patients.filter(p => 
    p.name?.toLowerCase().includes(search.toLowerCase()) || 
    (p.abha_id && p.abha_id.includes(search)) || 
    (p.unique_id && p.unique_id.includes(search))
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Feather name="search" size={20} color="#94a3b8" style={{marginRight: 8}} />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search by name, Unique ID, or ABHA..."
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Feather name="x" size={18} color="#94a3b8" />
          </TouchableOpacity>
        )}
      </View>

      <FlatList 
        data={filteredPatients}
        keyExtractor={item => item.id.toString()}
        renderItem={({item}) => (
          <TouchableOpacity 
            style={styles.patientCard}
            activeOpacity={0.7}
            onPress={() => openEditModal(item)}
          >
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={styles.patientName}>{item.name}</Text>
                <View style={styles.genderBadge}>
                  <Text style={styles.genderBadgeText}>{item.gender}</Text>
                </View>
              </View>
              <Text style={styles.patientDetails}>Age: {item.age_group} • ID: {item.unique_id}</Text>
              {item.address ? (
                <Text style={styles.patientExtra}>📍 {item.address}</Text>
              ) : null}
              {item.abha_id ? (
                <Text style={styles.patientExtra}>ABHA: {item.abha_id}</Text>
              ) : null}
            </View>
            <TouchableOpacity 
              style={styles.editBtn} 
              onPress={() => openEditModal(item)}
            >
              <Feather name="edit-2" size={18} color="#059669" />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40, padding: 20 }}>
            <Feather name="users" size={40} color="#cbd5e1" style={{ marginBottom: 12 }} />
            <Text style={{ textAlign: 'center', color: '#64748b', fontSize: 16 }}>No patient records found</Text>
            <Text style={{ textAlign: 'center', color: '#94a3b8', fontSize: 13, marginTop: 4 }}>Tap the + button below to add a person</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={openAddModal}>
        <Feather name="plus" size={24} color="white" />
      </TouchableOpacity>

      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingPatientId ? 'Edit Patient' : 'New Patient'}</Text>
            <TouchableOpacity onPress={() => setShowModal(false)} style={styles.closeModalBtn}>
              <Feather name="x" size={22} color="#0f172a" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Unique 14-Digit ID (Read Only)</Text>
            <TextInput style={[styles.input, { backgroundColor: '#f1f5f9', color: '#64748b' }]} value={uniqueId} editable={false} />

            <Text style={styles.label}>Full Name *</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Enter full name" />
            
            <Text style={styles.label}>Age Group</Text>
            <View style={styles.row}>
              {['0-5', '6-14', '15-59', '60+'].map(ag => (
                <TouchableOpacity key={ag} style={[styles.pill, ageGroup === ag && styles.pillActive]} onPress={() => setAgeGroup(ag)}>
                  <Text style={[styles.pillText, ageGroup === ag && styles.pillTextActive]}>{ag}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Gender</Text>
            <View style={styles.row}>
              {['Male', 'Female', 'Transgender'].map(g => (
                <TouchableOpacity key={g} style={[styles.pill, gender === g && styles.pillActive]} onPress={() => setGender(g)}>
                  <Text style={[styles.pillText, gender === g && styles.pillTextActive]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Address / House Details *</Text>
            <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="House number, landmark, locality" />

            <Text style={styles.label}>ABHA ID (Optional)</Text>
            <TextInput style={styles.input} value={abha} onChangeText={setAbha} placeholder="e.g. 14 digit ABHA" keyboardType="numeric" />

            <TouchableOpacity style={styles.submitBtn} onPress={handleSavePatient}>
              <Text style={styles.submitBtnText}>{editingPatientId ? 'Update Patient' : 'Save Patient'}</Text>
            </TouchableOpacity>
            <View style={{height: 40}} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 12, margin: 16, borderRadius: 8, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  searchInput: { flex: 1, fontSize: 16 },
  patientCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 16, marginHorizontal: 16, marginBottom: 8, borderRadius: 10, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  patientName: { fontSize: 17, fontWeight: 'bold', color: '#0f172a' },
  patientDetails: { fontSize: 13, color: '#64748b', marginTop: 2 },
  patientExtra: { fontSize: 12, color: '#059669', marginTop: 2, fontWeight: '500' },
  genderBadge: { backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  genderBadgeText: { fontSize: 11, color: '#475569', fontWeight: '600' },
  editBtn: { padding: 10, borderRadius: 20, backgroundColor: '#ecfdf5', marginLeft: 10 },
  closeModalBtn: { padding: 4, borderRadius: 16, backgroundColor: '#f1f5f9' },
  fab: { position: 'absolute', bottom: 24, right: 24, backgroundColor: '#059669', width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4, elevation: 4 },
  modalContainer: { flex: 1, backgroundColor: '#ffffff', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#0f172a' },
  form: { flex: 1 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#334155', marginBottom: 6, marginTop: 14 },
  input: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, fontSize: 15, backgroundColor: '#f8fafc' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#f8fafc' },
  pillActive: { backgroundColor: '#059669', borderColor: '#059669' },
  pillText: { color: '#64748b', fontWeight: '500' },
  pillTextActive: { color: '#ffffff' },
  submitBtn: { backgroundColor: '#059669', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 28 },
  submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
