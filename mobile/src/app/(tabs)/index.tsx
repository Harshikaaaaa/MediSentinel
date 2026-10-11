import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';

export default function HomeScreen() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ totalPatients: 0 });
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    router.replace('/');
  };

  useEffect(() => {
    const loadUserAndStats = async () => {
      try {
        const userStr = await AsyncStorage.getItem('user');
        if (userStr) {
          const userData = JSON.parse(userStr);
          setUser(userData);
          
          // Fetch patients to count them
          const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/patients?pincode=${userData.village}`);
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

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.title}>ASHA Portal</Text>
          <TouchableOpacity onPress={handleLogout} style={{ padding: 8, backgroundColor: '#fee2e2', borderRadius: 8 }}>
            <Feather name="log-out" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>Welcome back, {user?.full_name}</Text>
        
        <View style={styles.statContainer}>
          <View style={[styles.statBox, { marginBottom: 12 }]}>
            <Text style={styles.statLabel}>Village Pincode</Text>
            <Text style={styles.statValue}>{user?.village || 'Unknown'}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Patients Managed</Text>
            <Text style={styles.statValue}>{stats.totalPatients}</Text>
          </View>
        </View>
      </View>
    </View>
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
});
