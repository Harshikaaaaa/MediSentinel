import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Modal, TextInput, Alert, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Feather } from '@expo/vector-icons';

export default function PatientsScreen() {
  const [patients, setPatients] = useState([]);
  const [user, setUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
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

  const loadData = async () => {
    try {
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const userData = JSON.parse(userStr);
        setUser(userData);
        fetchPatients(userData.village);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPatients = async (pincode) => {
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

  const handleAddPatient = async () => {
    if (!name || !address) {
      Alert.alert('Error', 'Name and address are required');
      return;
    }
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/patients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          age_group: ageGroup,
          gender,
          address,
          abha_id: abha,
          pincode: user.village,
          created_by: user.id,
          unique_id: uniqueId,
        }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        Alert.alert('Success', 'Patient added successfully!');
        setShowModal(false);
        setName('');
        setAddress('');
        setAbha('');
        fetchPatients(user.village);
      } else {
        Alert.alert('Error', 'Could not save patient');
      }
    } catch (e) {
      Alert.alert('Error', 'Network error');
    }
  };

  const filteredPatients = patients.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || (p.abha_id && p.abha_id.includes(search)) || (p.unique_id && p.unique_id.includes(search)));

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Feather name="search" size={20} color="#94a3b8" style={{marginRight: 8}} />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search by name or ABHA ID..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList 
        data={filteredPatients}
        keyExtractor={item => item.id.toString()}
        renderItem={({item}) => (
          <View style={styles.patientCard}>
            <View>
              <Text style={styles.patientName}>{item.name}</Text>
              <Text style={styles.patientDetails}>{item.gender} • {item.age_group} • ID: {item.unique_id}</Text>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20, color: '#64748b'}}>No patients found</Text>}
      />

      <TouchableOpacity style={styles.fab} onPress={() => {
        setUniqueId(Math.floor(10000000000000 + Math.random() * 90000000000000).toString());
        setShowModal(true);
      }}>
        <Feather name="plus" size={24} color="white" />
      </TouchableOpacity>

      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>New Patient</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Feather name="x" size={24} color="#0f172a" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.form}>
            <Text style={styles.label}>Unique ID (Auto Generated)</Text>
            <TextInput style={[styles.input, { backgroundColor: '#f1f5f9', color: '#64748b' }]} value={uniqueId} editable={false} />

            <Text style={styles.label}>Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Full Name" />
            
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

            <Text style={styles.label}>Address</Text>
            <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="House number, street, etc." />

            <Text style={styles.label}>ABHA ID (Optional)</Text>
            <TextInput style={styles.input} value={abha} onChangeText={setAbha} placeholder="e.g. 14 digit ABHA" keyboardType="numeric" />

            <TouchableOpacity style={styles.submitBtn} onPress={handleAddPatient}>
              <Text style={styles.submitBtnText}>Save Patient</Text>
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
  patientCard: { backgroundColor: 'white', padding: 16, marginHorizontal: 16, marginBottom: 8, borderRadius: 8, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  patientName: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 4 },
  patientDetails: { fontSize: 14, color: '#64748b' },
  fab: { position: 'absolute', bottom: 24, right: 24, backgroundColor: '#059669', width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowOffset: { width: 0, height: 2 }, shadowRadius: 4, elevation: 4 },
  modalContainer: { flex: 1, backgroundColor: '#ffffff', padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, marginTop: 10 },
  modalTitle: { fontSize: 24, fontWeight: 'bold', color: '#0f172a' },
  form: { flex: 1 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#334155', marginBottom: 8, marginTop: 16 },
  input: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, padding: 12, fontSize: 16, backgroundColor: '#f8fafc' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0', backgroundColor: '#f8fafc' },
  pillActive: { backgroundColor: '#059669', borderColor: '#059669' },
  pillText: { color: '#64748b', fontWeight: '500' },
  pillTextActive: { color: '#ffffff' },
  submitBtn: { backgroundColor: '#059669', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 32 },
  submitBtnText: { color: 'white', fontWeight: 'bold', fontSize: 16 }
});
