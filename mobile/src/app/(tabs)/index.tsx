import React, { useState, useEffect, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, Modal, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useNavigation } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import OutbreakAlertBanner from '../../components/OutbreakAlertBanner';

export default function HomeScreen() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState({ totalPatients: 0 });
  const [loading, setLoading] = useState(true);
  const [profileVisible, setProfileVisible] = useState(false);
  const router = useRouter();
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => setProfileVisible(true)}
          style={styles.headerProfileButton}
          activeOpacity={0.7}
        >
          <View style={styles.headerProfileBadge}>
            <Feather name="user" size={18} color="#059669" />
          </View>
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const handleLogout = async () => {
    try {
      setProfileVisible(false);
      await AsyncStorage.removeItem('user');
      setUser(null);
      const parentNav = navigation.getParent();
      if (parentNav) {
        parentNav.reset({
          index: 0,
          routes: [{ name: 'index' }],
        });
        return;
      }
    } catch (e) {
      console.error('Logout error:', e);
    }
    try {
      router.dismissAll();
    } catch (e) {}
    router.replace('/');
  };

  const getAssignedPincode = (u: any) => {
    const rawPin = u?.pincode ? String(u.pincode).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawPin)) return rawPin;
    const rawVillage = u?.village ? String(u.village).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawVillage)) return rawVillage;
    if (rawPin) return rawPin;
    return '600014';
  };

  useEffect(() => {
    const loadUserAndStats = async () => {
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
          const pin = getAssignedPincode(userData);
          const queryPins = userData.village ? `${pin},${userData.village}` : pin;
          
          // Fetch patients to count them
          const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/patients?pincode=${queryPins}`);
          const data = await res.json();
          if (data.status === 'success') {
            setStats({ totalPatients: data.data.length });
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadUserAndStats();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  const assignedPincode = getAssignedPincode(user);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <OutbreakAlertBanner />
      <View style={styles.card}>
        <Text style={styles.title}>ASHA Portal</Text>
        <Text style={styles.subtitle}>Welcome back, {user?.full_name}</Text>
        
        <View style={styles.statContainer}>
          <View style={[styles.statBox, { marginBottom: 12 }]}>
            <Text style={styles.statLabel}>Assigned Pincode</Text>
            <Text style={styles.statValue}>📍 {assignedPincode}</Text>
            {user?.village && user?.village !== assignedPincode ? (
              <Text style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
                Locality: <Text style={{ color: '#0f172a', fontWeight: '600' }}>{user.village}</Text>
              </Text>
            ) : null}
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Patients Managed</Text>
            <Text style={styles.statValue}>{stats.totalPatients}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.cardLogoutButton} 
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <Feather name="log-out" size={16} color="#ef4444" style={{ marginRight: 8 }} />
          <Text style={styles.cardLogoutText}>Log Out</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Details Modal */}
      <Modal
        visible={profileVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setProfileVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setProfileVisible(false)}
        >
          <TouchableOpacity 
            style={styles.profileModalCard} 
            activeOpacity={1} 
            onPress={(e) => e.stopPropagation?.()}
          >
            {/* Modal Header */}
            <View style={styles.profileModalHeader}>
              <Text style={styles.profileModalTitle}>ASHA Profile</Text>
              <TouchableOpacity 
                onPress={() => setProfileVisible(false)}
                style={styles.closeBtn}
              >
                <Feather name="x" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            {/* Profile Avatar & Info */}
            <View style={styles.profileAvatarSection}>
              <View style={styles.profileAvatarLarge}>
                <Feather name="user" size={38} color="#059669" />
              </View>
              <Text style={styles.profileName}>{user?.full_name || 'ASHA Worker'}</Text>
              <View style={styles.badgePill}>
                <Feather name="shield" size={12} color="#059669" style={{ marginRight: 4 }} />
                <Text style={styles.badgeText}>Registered ASHA Agent</Text>
              </View>
            </View>

            {/* Details */}
            <View style={styles.profileDetailsList}>
              <View style={styles.profileDetailRow}>
                <View style={styles.profileDetailIcon}>
                  <Feather name="map-pin" size={16} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileDetailLabel}>Assigned Pincode</Text>
                  <Text style={styles.profileDetailValue}>{assignedPincode}</Text>
                </View>
              </View>

              {user?.village && user?.village !== assignedPincode ? (
                <View style={styles.profileDetailRow}>
                  <View style={styles.profileDetailIcon}>
                    <Feather name="navigation" size={16} color="#059669" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.profileDetailLabel}>Registered Locality</Text>
                    <Text style={styles.profileDetailValue}>{user.village}</Text>
                  </View>
                </View>
              ) : null}

              <View style={styles.profileDetailRow}>
                <View style={styles.profileDetailIcon}>
                  <Feather name="phone" size={16} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileDetailLabel}>Phone Number</Text>
                  <Text style={styles.profileDetailValue}>{user?.phone_number || user?.phone || 'Not Specified'}</Text>
                </View>
              </View>

              <View style={[styles.profileDetailRow, { marginBottom: 0 }]}>
                <View style={styles.profileDetailIcon}>
                  <Feather name="users" size={16} color="#059669" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.profileDetailLabel}>Patients Registered</Text>
                  <Text style={styles.profileDetailValue}>{stats.totalPatients} Patients</Text>
                </View>
              </View>
            </View>

            {/* Logout Button */}
            <TouchableOpacity 
              style={styles.profileLogoutBtn} 
              onPress={handleLogout}
              activeOpacity={0.8}
            >
              <Feather name="log-out" size={18} color="#ffffff" style={{ marginRight: 8 }} />
              <Text style={styles.profileLogoutText}>Log Out</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f1f5f9',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerProfileButton: {
    marginRight: 16,
  },
  headerProfileBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#059669',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 20,
  },
  statContainer: {
    flexDirection: 'column',
  },
  statBox: {
    width: '100%',
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#059669',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  profileModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  profileModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
  },
  profileAvatarSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  profileAvatarLarge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#ecfdf5',
    borderWidth: 2,
    borderColor: '#a7f3d0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  profileName: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 6,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#15803d',
  },
  profileDetailsList: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  profileDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  profileDetailIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  profileDetailLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  profileDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginTop: 1,
  },
  profileLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 10,
  },
  profileLogoutText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  cardLogoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  cardLogoutText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '600',
  },
});
