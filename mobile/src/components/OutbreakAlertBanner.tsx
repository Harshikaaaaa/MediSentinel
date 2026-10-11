import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

interface OutbreakAlert {
  id: number;
  village_name: string;
  district?: string;
  state?: string;
  symptom: string;
  case_count: number;
  status: string;
  distance_km: number;
  source: string;
}

export default function OutbreakAlertBanner() {
  const [alerts, setAlerts] = useState<OutbreakAlert[]>([]);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUserAndCheckAlerts();
  }, []);

  const loadUserAndCheckAlerts = async () => {
    try {
      const userStr = await AsyncStorage.getItem('user');
      if (!userStr) return;
      const u = JSON.parse(userStr);
      setUser(u);

      let lat = u.latitude;
      let lon = u.longitude;

      // Try quick current location if permitted
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          lat = loc.coords.latitude;
          lon = loc.coords.longitude;
        }
      } catch (locErr) {
        // Fall back to worker's registered coordinates
      }

      let url = `${process.env.EXPO_PUBLIC_BACKEND_URL}/api/asha/nearby-alerts?user_id=${u.id}&radius_km=50`;
      if (lat && lon) {
        url += `&latitude=${lat}&longitude=${lon}`;
      }

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'success' && Array.isArray(data.alerts)) {
          setAlerts(data.alerts);
        }
      }
    } catch (err) {
      console.log('Error checking nearby outbreak alerts:', err);
    }
  };

  if (!alerts || alerts.length === 0) {
    return null;
  }

  return (
    <View style={styles.bannerContainer} pointerEvents="none">
      <View style={styles.headerRow}>
        <View style={styles.iconContainer}>
          <Feather name="alert-triangle" size={18} color="#b45309" />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.tagPill}>
            <Text style={styles.tagText}>OUTBREAK ADVISORY • WITHIN 50 KM</Text>
          </View>
          <Text style={styles.titleText}>Outbreak Detected in Jurisdiction Area</Text>
        </View>
      </View>

      <View style={styles.alertList}>
        {alerts.slice(0, 3).map((alert, idx) => (
          <View key={alert.id || idx} style={styles.alertCard}>
            <View style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.alertHighlight}>
                {alert.symptom} Outbreak: <Text style={{ fontWeight: 'normal', color: '#78350f' }}>{alert.village_name}</Text>
              </Text>
            </View>
            <Text style={styles.alertMeta}>
              📍 ~{alert.distance_km} km away • {alert.case_count} cases reported • Severity: {alert.status}
            </Text>
          </View>
        ))}
      </View>

      <Text style={styles.footerNote}>
        ℹ️ Automated surveillance notice for local ASHA personnel. Maintain heightened symptom tracking.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    backgroundColor: '#fffbeb', // Warm amber/yellow
    borderWidth: 1.5,
    borderColor: '#f59e0b', // Vibrant amber/orange
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderLeftWidth: 5,
    borderLeftColor: '#d97706',
    shadowColor: '#d97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#fef3c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  tagPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 2,
  },
  tagText: {
    color: '#b45309',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  titleText: {
    color: '#92400e',
    fontSize: 14,
    fontWeight: 'bold',
  },
  alertList: {
    marginTop: 4,
    gap: 6,
  },
  alertCard: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#d97706',
    marginRight: 6,
  },
  alertHighlight: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#92400e',
    flex: 1,
  },
  alertMeta: {
    fontSize: 11,
    color: '#b45309',
    marginTop: 3,
    marginLeft: 12,
    fontWeight: '500',
  },
  footerNote: {
    fontSize: 11,
    color: '#b45309',
    marginTop: 8,
    fontStyle: 'italic',
    lineHeight: 14,
  },
});
