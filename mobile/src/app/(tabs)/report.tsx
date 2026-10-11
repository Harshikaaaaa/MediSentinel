import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, ActivityIndicator, Modal, FlatList } from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Feather } from '@expo/vector-icons';
import HumanBodySelector from '../../components/HumanBodySelector';
import OutbreakAlertBanner from '../../components/OutbreakAlertBanner';

const REGION_SYMPTOM_MAP: Record<string, string[]> = {
  'head': [
    'Fever', 'Headache', 'Dizziness', 'Vision Problems', 
    'Sore Throat', 'Loss of Taste/Smell', 'Ear Pain', 'Nasal Congestion', 'Confusion'
  ],
  'chest': [
    'Cough', 'Breathing Difficulty', 'Chest Pain', 'Palpitations', 'Wheezing', 'Coughing up Blood'
  ],
  'abdomen': [
    'Abdominal Pain', 'Nausea', 'Diarrhea', 'Vomiting', 'Constipation', 'Bloating', 'Loss of Appetite'
  ],
  'pelvis': [
    'Pelvic Pain', 'Painful Urination', 'Blood in Urine', 'Irregular Bleeding', 'Rash (Groin)'
  ],
  'arms': [
    'Arm Pain', 'Joint Pain (Shoulder/Elbow/Wrist)', 'Numbness/Tingling (Arms)', 'Rash (Arms)', 'Muscle Weakness (Arms)'
  ],
  'legs': [
    'Leg Pain', 'Joint Pain (Hip/Knee/Ankle)', 'Swelling (Edema)', 'Numbness/Tingling (Legs)', 'Rash (Legs)', 'Muscle Weakness (Legs)'
  ]
};

const SYMPTOMS_DICT: Record<string, string[]> = {
    // Head & Neck
    "Fever": ["Low Grade (<100°F)", "High Grade (>101°F)", "With Chills", "Continuous", "Intermittent"],
    "Headache": ["Mild", "Severe", "Throbbing", "One-sided (Migraine)", "Tension/Band-like"],
    "Dizziness": ["Lightheadedness", "Vertigo (Spinning)", "Fainting Spells"],
    "Vision Problems": ["Blurry Vision", "Double Vision", "Sensitivity to Light", "Loss of Vision"],
    "Sore Throat": ["Mild Pain", "Difficulty Swallowing", "With White Patches"],
    "Loss of Taste/Smell": ["Partial Loss", "Complete Loss", "Altered Taste/Smell"],
    "Ear Pain": ["Sharp Pain", "Dull Ache", "With Discharge", "Hearing Loss"],
    "Nasal Congestion": ["Runny Nose", "Stuffy Nose", "Sinus Pressure", "Yellow/Green Discharge"],
    "Confusion": ["Mild Disorientation", "Severe Delirium", "Memory Loss"],

    // Chest & Upper Back
    "Cough": ["Dry Cough", "Wet/Productive Cough", "Barking Cough", "Chronic (>3 weeks)"],
    "Coughing up Blood": ["Streaks of Blood", "Large amounts (Hemoptysis)"],
    "Breathing Difficulty": ["Mild Shortness of Breath", "Severe at Rest", "Painful Breathing (Pleurisy)"],
    "Chest Pain": ["Sharp/Stabbing", "Dull/Aching", "Crushing Pressure", "Radiating to Jaw/Arm"],
    "Palpitations": ["Fast Heartbeat", "Irregular/Fluttering", "With Dizziness"],
    "Wheezing": ["Mild Whistling", "Severe Gasping", "Asthmatic"],

    // Abdomen & Spine
    "Abdominal Pain": ["Upper Abdomen", "Lower Abdomen", "Cramps", "Severe/Sharp", "Radiating to Back"],
    "Nausea": ["Mild", "Severe", "Persistent"],
    "Vomiting": ["Once/Twice", "Persistent", "Projectile", "With Blood"],
    "Diarrhea": ["Watery", "Bloody (Dysentery)", "Mucus", "More than 5 times/day"],
    "Constipation": ["Mild/Occasional", "Severe (>3 days)", "With Severe Pain"],
    "Bloating": ["Mild Discomfort", "Severe Swelling", "With Excessive Gas"],
    "Loss of Appetite": ["Recent", "Chronic/Weight Loss"],

    // Pelvis
    "Pelvic Pain": ["Dull Ache", "Sharp Pain", "Cramping"],
    "Painful Urination": ["Mild Burning", "Severe Pain", "Frequent Urge"],
    "Blood in Urine": ["Pinkish", "Dark Red/Brown", "With Clots"],
    "Irregular Bleeding": ["Spotting", "Heavy Bleeding", "Post-menopausal"],
    "Rash (Groin)": ["Itchy/Red", "Blisters", "Fungal-like"],

    // Arms
    "Arm Pain": ["Muscle Ache", "Sharp/Shooting", "Radiating"],
    "Joint Pain (Shoulder/Elbow/Wrist)": ["Mild Stiffness", "Severe/Swollen", "Red/Warm"],
    "Numbness/Tingling (Arms)": ["Fingers only", "Entire Arm", "Pins and Needles"],
    "Rash (Arms)": ["Red Spots", "Itchy/Hives", "Blisters", "Dry/Scaly"],
    "Muscle Weakness (Arms)": ["Mild", "Unable to Lift Items"],

    // Legs
    "Leg Pain": ["Calf Cramps", "Thigh Pain", "Deep Bone Ache", "Shooting down leg (Sciatica)"],
    "Joint Pain (Hip/Knee/Ankle)": ["Mild Stiffness", "Severe/Swollen", "Difficulty Walking"],
    "Swelling (Edema)": ["Pitting (Leaves dent)", "Non-pitting", "Red and Warm"],
    "Numbness/Tingling (Legs)": ["Toes only", "Entire Leg", "Pins and Needles"],
    "Rash (Legs)": ["Red Spots", "Itchy/Hives", "Blisters", "Ulcers/Open Wounds"],
    "Muscle Weakness (Legs)": ["Mild", "Unable to Stand/Walk"]
};

export default function ReportScreen() {
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [localityDropdownOpen, setLocalityDropdownOpen] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [selectedRegion, setSelectedRegion] = useState('head');
  const [currentMajor, setCurrentMajor] = useState('Fever');
  const [currentSub, setCurrentSub] = useState(SYMPTOMS_DICT['Fever'][0]);

  const handleRegionSelect = (regionId: string) => {
    setSelectedRegion(regionId);
    const availableSymptoms = REGION_SYMPTOM_MAP[regionId] || Object.keys(SYMPTOMS_DICT);
    setCurrentMajor(availableSymptoms[0]);
    setCurrentSub(SYMPTOMS_DICT[availableSymptoms[0]][0]);
  };

  const handleAddSymptom = () => {
    const combined = `${currentMajor} - ${currentSub}`;
    if (!selectedSymptoms.includes(combined)) {
      setSelectedSymptoms([...selectedSymptoms, combined]);
    }
  };

  const removeSymptom = (symToRemove: string) => {
    setSelectedSymptoms(selectedSymptoms.filter(s => s !== symToRemove));
  };
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [pincode, setPincode] = useState('');
  const [places, setPlaces] = useState<any[]>([]);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [fetchingLocation, setFetchingLocation] = useState(false);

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

      let reverseGeocode = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude
      });

      if (reverseGeocode && reverseGeocode.length > 0) {
        let loc = reverseGeocode[0];
        if (loc.postalCode) {
          setPincode(loc.postalCode);
          fetchPincodeDetails(loc.postalCode);
        } else {
          Alert.alert('Notice', 'Could not determine Pincode from GPS. Please enter manually.');
        }
      } else {
        Alert.alert('Notice', 'Could not determine location details.');
      }
    } catch (error) {
      Alert.alert('Error', 'Could not fetch location');
    }
    setFetchingLocation(false);
  };
  const [selectedLocality, setSelectedLocality] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [fetchingPincode, setFetchingPincode] = useState(false);
  const router = useRouter();
  const navigation = useNavigation();

  const getAssignedPincode = (u: any, pin?: string) => {
    const rawPin = u?.pincode ? String(u.pincode).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawPin)) return rawPin;
    if (pin) {
      const cleanPin = String(pin).replace(/\s+/g, '').trim();
      if (/^\d{6}$/.test(cleanPin)) return cleanPin;
    }
    const rawVillage = u?.village ? String(u.village).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawVillage)) return rawVillage;
    if (rawPin) return rawPin;
    return '600014';
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    const storedUser = await AsyncStorage.getItem('user');
    if (!storedUser) {
      router.replace('/');
      return;
    }
    let u = JSON.parse(storedUser);

    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/users/${u.id}`);
      if (res.ok) {
        const fresh = await res.json();
        if (fresh?.user) {
          u = fresh.user;
          await AsyncStorage.setItem('user', JSON.stringify(u));
        }
      }
    } catch (e) {}

    setUser(u);
    const pin = getAssignedPincode(u);
    setPincode(pin);
    if (pin && /^\d{6}$/.test(pin)) {
       fetchPincodeDetails(pin, u.village);
       fetchPatients(`${pin},${u.village || ''}`);
    } else {
       fetchPatients(u.village || pin);
    }
  };

  const fetchPatients = async (pin: string) => {
    try {
      const res = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/patients?pincode=${pin}`);
      const data = await res.json();
      if (data.status === 'success') {
        setPatients(data.data);
      }
    } catch(e){}
  };

  const fetchPincodeDetails = async (pin: string, defaultLocality = '') => {
    setPincode(pin);
    if (pin.length === 6) {
      setFetchingPincode(true);
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
        const data = await res.json();
        if (data && data[0] && data[0].Status === "Success") {
          const postOffices = data[0].PostOffice;
          setPlaces(postOffices);
          setSelectedState(postOffices[0].State || '');
          if (defaultLocality) {
             setSelectedLocality(defaultLocality);
          } else if (postOffices.length === 1) {
             setSelectedLocality(postOffices[0].Name);
          } else {
             setSelectedLocality('');
          }
        } else {
          setPlaces([]);
          setSelectedLocality('');
        }
      } catch (err) {
        console.log("Pincode fetch error", err);
      }
      setFetchingPincode(false);
    }
  };



  const handleLogout = async () => {
    try {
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
    } catch(e) {}
    try {
      router.dismissAll();
    } catch(e) {}
    router.replace('/');
  };

  const handleSubmit = async () => {
    if (!selectedPatientId || selectedSymptoms.length === 0) {
      Alert.alert('Error', 'Please select a patient and at least one symptom');
      return;
    }

    setLoading(true);
    const symptomString = selectedSymptoms.join(', ');

    const assignedPin = getAssignedPincode(user, pincode);
    let lat = user.latitude;
    let lng = user.longitude;
    let pin = assignedPin || pincode;
    let locName = selectedLocality || user.village;

    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        let loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = loc.coords.latitude;
        lng = loc.coords.longitude;

        let reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });

        if (reverseGeocode && reverseGeocode.length > 0 && reverseGeocode[0].postalCode) {
          const detectedPin = String(reverseGeocode[0].postalCode).replace(/\s+/g, '').trim();
          const cleanAssigned = String(assignedPin).replace(/\s+/g, '').trim();
          if (/^\d{6}$/.test(cleanAssigned) && /^\d{6}$/.test(detectedPin)) {
            if (detectedPin !== cleanAssigned) {
              setLoading(false);
              Alert.alert(
                'Location Mismatch',
                `You are registered to pincode ${cleanAssigned}. ASHA workers can only submit reports from within their assigned pincode.\n\nDetected GPS Pincode: ${detectedPin}`
              );
              return;
            }
          }
        }
      } else {
        setLoading(false);
        Alert.alert('GPS Required', 'Please enable location permissions to verify your reporting jurisdiction.');
        return;
      }
    } catch (e) {
      console.log('Live location verification warning:', e);
    }

    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/asha/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reporter_id: user.id,
          village_id: null,
          village_name: locName,
          state: selectedState,
          patient_id: parseInt(selectedPatientId),
          age_group: patients.find(p => p.id.toString() === selectedPatientId)?.age_group || '',
          gender: patients.find(p => p.id.toString() === selectedPatientId)?.gender || '',
          symptom: symptomString,
          pincode: pin,
          latitude: lat,
          longitude: lng,
        }),
      });

      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        Alert.alert('Submission Failed', data.detail || 'Could not submit report');
        return;
      }
    } catch (error) {
      setLoading(false);
      Alert.alert('Error', 'Network error. Could not reach server.');
      return;
    }

    Alert.alert('Success', 'Symptom report submitted successfully!');
    setSelectedPatientId('');
    setSelectedSymptoms([]);
  };

  if (!user) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  const selectedPatient = patients.find(p => p.id?.toString() === selectedPatientId);
  const filteredPatients = patients.filter(p => 
    p.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
    (p.unique_id && p.unique_id.includes(patientSearch)) ||
    (p.abha_id && p.abha_id.includes(patientSearch))
  );

  return (
    <View style={styles.mainContainer}>
      
      <ScrollView contentContainerStyle={styles.container}>
        <OutbreakAlertBanner />
        <View style={styles.card}>
          <Text style={styles.title}>Submit Symptom Report</Text>

          <View style={styles.locationAssignmentCard}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle} numberOfLines={1}>Jurisdiction Assignment</Text>
              <View style={styles.verifiedBadge}>
                <Feather name="shield" size={12} color="#059669" style={{ marginRight: 4 }} />
                <Text style={styles.verifiedBadgeText}>GPS Verified</Text>
              </View>
            </View>
            
            <View style={{ backgroundColor: '#ffffff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 10 }}>
              <Text style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold' }}>Assigned Pincode</Text>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginTop: 2 }}>
                📍 {getAssignedPincode(user, pincode) || '600014'}
              </Text>
              {user.village && user.village !== getAssignedPincode(user, pincode) ? (
                <Text style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
                  Registered Locality: <Text style={{ color: '#0f172a', fontWeight: '500' }}>{user.village}</Text>
                </Text>
              ) : null}
            </View>

            {places.length > 0 && (
              <View>
                <Text style={styles.labelSmall}>Select Locality/Village</Text>
                <TouchableOpacity 
                  style={[styles.input, { backgroundColor: 'white', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 0 }]}
                  onPress={() => setLocalityDropdownOpen(!localityDropdownOpen)}
                >
                  <Text style={{ color: selectedLocality ? '#0f172a' : '#94a3b8', fontWeight: selectedLocality ? '600' : 'normal', flex: 1 }} numberOfLines={1}>
                    {selectedLocality || 'Choose Locality/Village...'}
                  </Text>
                  <Feather name={localityDropdownOpen ? "chevron-up" : "chevron-down"} size={20} color="#64748b" />
                </TouchableOpacity>

                {localityDropdownOpen && (
                  <View style={{ backgroundColor: 'white', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, marginTop: 4, maxHeight: 160, overflow: 'hidden' }}>
                    <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled">
                      {places.map((place, index) => (
                        <TouchableOpacity 
                          key={index} 
                          style={[
                            { padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
                            selectedLocality === place.Name && { backgroundColor: '#ecfdf5' }
                          ]}
                          onPress={() => {
                            setSelectedLocality(place.Name);
                            setLocalityDropdownOpen(false);
                          }}
                        >
                          <Text style={{ color: selectedLocality === place.Name ? '#059669' : '#334155', fontWeight: selectedLocality === place.Name ? '600' : 'normal' }}>
                            {place.Name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}
              </View>
            )}
          </View>

          <Text style={styles.label}>Select Patient</Text>
          {patients.length === 0 ? (
            <View style={{ backgroundColor: '#fff', borderRadius: 8, padding: 16, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 15, alignItems: 'center' }}>
              <Text style={{ color: '#64748b', fontStyle: 'italic', textAlign: 'center' }}>
                No patients registered in this pincode yet.
              </Text>
              <Text style={{ color: '#059669', fontSize: 13, marginTop: 6, fontWeight: '500' }}>
                Go to Records tab to register patients
              </Text>
            </View>
          ) : (
            <View style={{ marginBottom: 16 }}>
              <TouchableOpacity
                style={styles.patientSelectorButton}
                onPress={() => setPatientModalOpen(true)}
                activeOpacity={0.7}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <View style={styles.patientAvatarIcon}>
                    <Feather name="user" size={18} color="#059669" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    {selectedPatient ? (
                      <>
                        <Text style={styles.selectedPatientNameText}>{selectedPatient.name}</Text>
                        <Text style={styles.selectedPatientSubText}>
                          {selectedPatient.gender} • {selectedPatient.age_group} • ID: {selectedPatient.unique_id}
                        </Text>
                      </>
                    ) : (
                      <Text style={styles.placeholderPatientText}>Select patient from records...</Text>
                    )}
                  </View>
                </View>
                <Feather name="chevron-down" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>
          )}

          {/* Searchable Patient Picker Modal */}
          <Modal visible={patientModalOpen} animationType="slide" presentationStyle="pageSheet">
            <View style={styles.patientModalContainer}>
              <View style={styles.patientModalHeader}>
                <Text style={styles.patientModalTitle}>Select Patient</Text>
                <TouchableOpacity onPress={() => setPatientModalOpen(false)} style={styles.closeModalBtn}>
                  <Feather name="x" size={22} color="#0f172a" />
                </TouchableOpacity>
              </View>

              <View style={styles.patientModalSearchBar}>
                <Feather name="search" size={18} color="#94a3b8" style={{ marginRight: 8 }} />
                <TextInput
                  style={{ flex: 1, fontSize: 15 }}
                  placeholder="Search by name, ID, or ABHA..."
                  value={patientSearch}
                  onChangeText={setPatientSearch}
                />
                {patientSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setPatientSearch('')}>
                    <Feather name="x" size={16} color="#94a3b8" />
                  </TouchableOpacity>
                )}
              </View>

              <FlatList
                data={filteredPatients}
                keyExtractor={item => item.id.toString()}
                renderItem={({ item }) => {
                  const isSelected = selectedPatientId === item.id.toString();
                  return (
                    <TouchableOpacity
                      style={[styles.patientPickerRow, isSelected && styles.patientPickerRowSelected]}
                      onPress={() => {
                        setSelectedPatientId(item.id.toString());
                        setPatientModalOpen(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.patientPickerName, isSelected && { color: '#059669' }]}>
                          {item.name}
                        </Text>
                        <Text style={styles.patientPickerDetails}>
                          {item.gender} • {item.age_group} • ID: {item.unique_id}
                        </Text>
                        {item.address ? (
                          <Text style={styles.patientPickerAddress}>📍 {item.address}</Text>
                        ) : null}
                      </View>
                      {isSelected && (
                        <Feather name="check" size={20} color="#059669" />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <View style={{ alignItems: 'center', marginTop: 30, padding: 20 }}>
                    <Text style={{ color: '#64748b', fontSize: 15 }}>No matching patients found</Text>
                  </View>
                }
              />
            </View>
          </Modal>

          <Text style={styles.label}>Body Region</Text>
          <View style={{ backgroundColor: '#F8FAFC', borderRadius: 16, padding: 10, marginBottom: 15, alignItems: 'center' }}>
            <HumanBodySelector selectedRegion={selectedRegion} onSelectRegion={handleRegionSelect} />
          </View>

          <Text style={styles.label}>Condition</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 15 }}>
            {(REGION_SYMPTOM_MAP[selectedRegion] || Object.keys(SYMPTOMS_DICT)).map(major => (
              <TouchableOpacity 
                key={major} 
                style={[styles.chip, currentMajor === major && styles.chipSelected, { marginRight: 8 }]} 
                onPress={() => { setCurrentMajor(major); setCurrentSub(SYMPTOMS_DICT[major][0]); }}
              >
                <Text style={[styles.chipText, currentMajor === major && styles.chipTextSelected]}>{major}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.label}>Severity / Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 15 }}>
            {SYMPTOMS_DICT[currentMajor].map(sub => (
              <TouchableOpacity 
                key={sub} 
                style={[styles.chip, currentSub === sub && styles.chipSelected, { marginRight: 8, backgroundColor: currentSub === sub ? '#DBEAFE' : '#F1F5F9', borderColor: currentSub === sub ? '#3B82F6' : '#E2E8F0' }]} 
                onPress={() => setCurrentSub(sub)}
              >
                <Text style={[styles.chipText, currentSub === sub && styles.chipTextSelected, { color: currentSub === sub ? '#1D4ED8' : '#475569' }]}>{sub}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity style={[styles.button, { backgroundColor: '#4F46E5', marginBottom: 20 }]} onPress={handleAddSymptom}>
            <Text style={styles.buttonText}>+ Add Symptom</Text>
          </TouchableOpacity>

          {selectedSymptoms.length > 0 && (
            <View style={styles.symptomsContainer}>
              {selectedSymptoms.map(sym => (
                <View key={sym} style={[styles.symptomChip, { backgroundColor: '#DBEAFE', borderColor: '#BFDBFE', flexDirection: 'row', alignItems: 'center' }]}>
                  <Text style={[styles.symptomChipText, { color: '#1E40AF', marginRight: 5 }]}>{sym}</Text>
                  <TouchableOpacity onPress={() => removeSymptom(sym)}>
                    <Text style={{ color: '#1E3A8A', fontWeight: 'bold' }}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Submit Report</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#3B82F6',
  },
  logoutText: {
    color: '#EF4444',
    fontWeight: '600',
  },
  container: {
    flexGrow: 1,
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
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  chipSelected: {
    backgroundColor: '#E0F2FE',
    borderColor: '#3B82F6',
  },
  chipText: {
    color: '#4B5563',
    fontWeight: '500',
  },
  chipTextSelected: {
    color: '#2563EB',
    fontWeight: '600',
  },
  symptomsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
  },
  symptomChip: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  symptomChipSelected: {
    backgroundColor: '#FEF2F2',
    borderColor: '#EF4444',
  },
  symptomChipText: {
    color: '#4B5563',
    fontWeight: '500',
  },
  symptomChipTextSelected: {
    color: '#DC2626',
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#3B82F6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  locationAssignmentCard: {
    backgroundColor: '#F9FAFB',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
    overflow: 'hidden',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1F2937',
    flexShrink: 1,
    marginRight: 8,
  },
  locationRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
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
  pickerContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    overflow: 'hidden',
  },
  pickerItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pickerItemSelected: {
    backgroundColor: '#EFF6FF',
  },
  pickerItemTextSelected: {
    color: '#2563EB',
    fontWeight: '600',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    flexShrink: 0,
    alignSelf: 'center',
  },
  verifiedBadgeText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: 'bold',
  },
  patientSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  patientAvatarIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPatientNameText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  selectedPatientSubText: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  placeholderPatientText: {
    fontSize: 15,
    color: '#94a3b8',
  },
  patientModalContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 20,
  },
  patientModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 10,
  },
  patientModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  closeModalBtn: {
    padding: 6,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
  },
  patientModalSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  patientPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    borderRadius: 8,
  },
  patientPickerRowSelected: {
    backgroundColor: '#ecfdf5',
  },
  patientPickerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  patientPickerDetails: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  patientPickerAddress: {
    fontSize: 12,
    color: '#059669',
    marginTop: 2,
    fontWeight: '500',
  },
});

