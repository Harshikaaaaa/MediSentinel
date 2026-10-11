import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Feather } from '@expo/vector-icons';

export default function RegisterScreen() {
  const [role, setRole] = useState('ASHA');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [pincode, setPincode] = useState('');
  const [village, setVillage] = useState('');
  const [places, setPlaces] = useState<any[]>([]);
  const [villageDropdownOpen, setVillageDropdownOpen] = useState(false);
  const [fetchingPincode, setFetchingPincode] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [idProof, setIdProof] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const router = useRouter();

  const fetchLocation = async () => {
    setFetchingLocation(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission to access location was denied');
        setFetchingLocation(false);
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setLatitude(location.coords.latitude);
      setLongitude(location.coords.longitude);

      // Reverse geocoding to get pincode
      let reverseGeocode = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      });

      if (reverseGeocode && reverseGeocode.length > 0) {
        const loc = reverseGeocode[0];
        if (loc.postalCode) {
          setPincode(loc.postalCode);
          fetchPincodeDetails(loc.postalCode);
        } else {
          Alert.alert('Notice', 'Could not determine Pincode from GPS. Please enter manually.');
        }
      } else {
        Alert.alert('Notice', 'Could not determine location details.');
      }
    } catch (error: any) {
      Alert.alert('Error fetching location', error?.message || 'Could not fetch GPS');
    }
    setFetchingLocation(false);
  };

  const fetchPincodeDetails = async (pin: string) => {
    setPincode(pin);
    if (pin.length === 6) {
      setFetchingPincode(true);
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
        const data = await res.json();
        if (data && data[0] && data[0].Status === "Success") {
          const postOffices = data[0].PostOffice;
          setPlaces(postOffices);
          if (postOffices.length === 1) {
            setVillage(postOffices[0].Name);
          } else {
             setVillage('');
          }
        } else {
          setPlaces([]);
          setVillage('');
        }
      } catch (err) {
        console.log("Pincode fetch error", err);
      }
      setFetchingPincode(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled) {
      setIdProof(result.assets[0]);
    }
  };

  const handleRegister = async () => {
    if (!fullName || !phone || !password || !village) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (!idProof) {
      Alert.alert('Error', 'Please upload an ID Proof');
      return;
    }

    setLoading(true);

    let idProofUrl = 'dummy_url_for_now';
    if (idProof.base64) {
      idProofUrl = `data:image/jpeg;base64,${idProof.base64}`;
    }

    try {
      // For Doctors, they might not register with /api/asha/register but for now we'll pass role or use a single unified register logic.
      // Since the API expects an ASHA worker (though main.py has logic for role='ASHA' and 'Doctor'), wait... the backend /api/asha/register has role fixed to 'ASHA' in main.py.
      // Let's call /api/users instead to create the user, but wait, the backend has /api/asha/register.
      // Let's pass the role to /api/asha/register.
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/asha/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: fullName,
          phone_number: phone,
          password: password,
          village: village,
          pincode: pincode,
          latitude: latitude,
          longitude: longitude,
          id_proof_url: idProofUrl,
          role: role,
        }),
      });

      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        Alert.alert('Registration Failed', data.detail || 'Could not register');
        return;
      }

    } catch (error) {
      setLoading(false);
      Alert.alert('Error', 'Network error. Could not reach server.');
      return;
    }

    Alert.alert(
      'Registration Successful',
      'Your account is pending admin approval. You cannot log in until approved.',
      [{ text: 'OK', onPress: () => router.replace('/') }]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{role === 'Doctor' ? 'District Doctor Registration' : 'ASHA Worker Registration'}</Text>
        <Text style={styles.subtitle}>Join MediSentinel network</Text>

        <View style={styles.roleContainer}>
          <TouchableOpacity 
            style={[styles.roleButton, role === 'ASHA' && styles.roleButtonActive]}
            onPress={() => setRole('ASHA')}
          >
            <Text style={[styles.roleText, role === 'ASHA' && styles.roleTextActive]}>ASHA Worker</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.roleButton, role === 'Doctor' && styles.roleButtonActive]}
            onPress={() => setRole('Doctor')}
          >
            <Text style={[styles.roleText, role === 'Doctor' && styles.roleTextActive]}>District Doctor</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={fullName}
          onChangeText={setFullName}
        />
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <View style={styles.locationAssignmentCard}>
          <Text style={styles.cardTitle}>Location Assignment</Text>
          <Text style={styles.locationHelpText}>
            {role === 'ASHA' 
              ? 'ASHA Workers are strictly bound to their physical location. Tap the GPS button to detect your assigned pincode.' 
              : 'Enter pincode or use GPS to assign your district/locality.'}
          </Text>

          {role === 'ASHA' ? (
            <View style={{ marginTop: 8 }}>
              <View style={styles.locationRow}>
                <View style={[styles.input, { flex: 1, marginBottom: 0, backgroundColor: '#f1f5f9', justifyContent: 'center' }]}>
                  <Text style={{ fontSize: 15, color: pincode ? '#0f172a' : '#94a3b8', fontWeight: pincode ? '600' : 'normal' }}>
                    {pincode ? `📍 Pincode: ${pincode}` : 'Auto-detect via GPS only'}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={[styles.searchBtn, { backgroundColor: '#059669', borderColor: '#059669', paddingHorizontal: 16 }]} 
                  onPress={fetchLocation} 
                  disabled={fetchingLocation}
                >
                  {fetchingLocation ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Feather name="map-pin" size={16} color="white" style={{ marginRight: 6 }} />
                      <Text style={{ color: 'white', fontWeight: 'bold' }}>Detect GPS</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
              {pincode ? (
                <Text style={{ color: '#059669', fontSize: 12, marginTop: 4, fontWeight: '500' }}>
                  ✓ GPS Verified: Lat {latitude?.toFixed(4)}, Long {longitude?.toFixed(4)}
                </Text>
              ) : null}
            </View>
          ) : (
            <View style={[styles.locationRow, { marginTop: 8 }]}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0, backgroundColor: 'white' }]}
                placeholder="Enter 6-digit Pincode"
                value={pincode}
                onChangeText={(t) => { setPincode(t); if(t.length !== 6) setPlaces([]); }}
                keyboardType="numeric"
                maxLength={6}
              />
              <TouchableOpacity 
                style={styles.searchBtn} 
                onPress={() => fetchPincodeDetails(pincode)} 
                disabled={fetchingPincode}
              >
                <Text style={styles.searchBtnText}>{fetchingPincode ? '...' : 'Search'}</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.searchBtn, { marginLeft: 8, paddingHorizontal: 12 }]} 
                onPress={fetchLocation} 
                disabled={fetchingLocation}
              >
                {fetchingLocation ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.searchBtnText}>📍</Text>}
              </TouchableOpacity>
            </View>
          )}

          {places.length > 0 && (
            <View style={{ marginTop: 14 }}>
              <Text style={styles.labelSmall}>Select Village/Locality ({places.length} available)</Text>
              <TouchableOpacity 
                style={[styles.input, { backgroundColor: 'white', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 0 }]}
                onPress={() => setVillageDropdownOpen(!villageDropdownOpen)}
              >
                <Text style={{ color: village ? '#0f172a' : '#94a3b8', fontWeight: village ? '600' : 'normal', flex: 1 }} numberOfLines={1}>
                  {village || 'Select Village/Locality from list...'}
                </Text>
                <Feather name={villageDropdownOpen ? "chevron-up" : "chevron-down"} size={20} color="#64748b" />
              </TouchableOpacity>

              {villageDropdownOpen && (
                <View style={{ backgroundColor: 'white', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, marginTop: 4, maxHeight: 180, overflow: 'hidden' }}>
                  <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                    {places.map((place, index) => (
                      <TouchableOpacity 
                        key={index} 
                        style={[
                          { padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
                          village === place.Name && { backgroundColor: '#ecfdf5' }
                        ]}
                        onPress={() => {
                          setVillage(place.Name);
                          setVillageDropdownOpen(false);
                        }}
                      >
                        <Text style={{ color: village === place.Name ? '#059669' : '#334155', fontWeight: village === place.Name ? '600' : 'normal' }}>
                          {place.Name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          )}

          {places.length === 0 && pincode.length === 6 && (
            <View style={{ marginTop: 12 }}>
               <TextInput
                style={[styles.input, { backgroundColor: 'white', marginBottom: 0 }]}
                placeholder="Manually enter Locality/Village"
                value={village}
                onChangeText={setVillage}
              />
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
          <Text style={styles.imageButtonText}>
            {idProof ? '✓ ID Proof Selected' : 'Upload ID Proof (Photo)'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Register</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.linkButton} onPress={() => router.replace('/')}>
          <Text style={styles.linkText}>Already have an account? Log in</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: 'white',
    padding: 24,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  roleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  roleButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  roleButtonActive: {
    backgroundColor: '#3B82F6',
  },
  roleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  roleTextActive: {
    color: 'white',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
  },
  imageButton: {
    backgroundColor: '#E5E7EB',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
  },
  imageButtonText: {
    color: '#4B5563',
    fontWeight: '600',
    fontSize: 16,
  },
  button: {
    backgroundColor: '#10B981',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  linkButton: {
    marginTop: 24,
    alignItems: 'center',
  },
  linkText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '500',
  },
  locationRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  gpsButton: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  gpsButtonText: {
    color: '#374151',
    fontWeight: '600',
  },
  locationText: {
    color: '#059669',
    fontSize: 14,
    marginBottom: 16,
    fontWeight: '500',
  },
  pickerContainer: {
    marginBottom: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  pickerLabel: {
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#374151',
  },
  pickerItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  locationAssignmentCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
    overflow: 'hidden',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 6,
  },
  locationHelpText: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 10,
    lineHeight: 18,
  },
  searchBtn: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 16,
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  searchBtnText: {
    color: '#374151',
    fontWeight: '600',
  },
  labelSmall: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
  },
  pickerItemSelected: {
    backgroundColor: '#EFF6FF',
  },
  pickerItemTextSelected: {
    color: '#2563EB',
    fontWeight: '600',
  },
});

