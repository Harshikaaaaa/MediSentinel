import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const SYMPTOMS = [
  'Fever', 'Cough', 'Shortness of breath', 
  'Diarrhea', 'Vomiting', 'Rash',
  'Headache', 'Body ache', 'Loss of taste or smell'
];

export default function ReportScreen() {
  const [ageGroup, setAgeGroup] = useState('');
  const [gender, setGender] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [pincode, setPincode] = useState('');
  const [places, setPlaces] = useState([]);
  const [selectedLocality, setSelectedLocality] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [fetchingPincode, setFetchingPincode] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    const storedUser = await AsyncStorage.getItem('user');
    if (!storedUser) {
      router.replace('/');
      return;
    }
    const u = JSON.parse(storedUser);
    setUser(u);
    if (u.pincode) {
       setPincode(u.pincode);
       fetchPincodeDetails(u.pincode, u.village);
    }
  };

  const fetchPincodeDetails = async (pin, defaultLocality = '') => {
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

  const toggleSymptom = (symptom) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    router.replace('/');
  };

  const handleSubmit = async () => {
    if (!ageGroup || !gender || selectedSymptoms.length === 0) {
      Alert.alert('Error', 'Please fill in all fields and select at least one symptom');
      return;
    }

    setLoading(true);
    const symptomString = selectedSymptoms.join(', ');

    let lat = user.latitude;
    let lng = user.longitude;
    let pin = pincode;
    let locName = selectedLocality || user.village;

    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        let loc = await Location.getCurrentPositionAsync({});
        lat = loc.coords.latitude;
        lng = loc.coords.longitude;
      }
    } catch (e) {
      console.log('Could not get live location, using registered location');
    }


    try {
      const response = await fetch(`${process.env.EXPO_PUBLIC_BACKEND_URL}/api/asha/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reporter_id: user.id,
          village_id: null, // let backend resolve from name/pincode
          village_name: locName,
          state: selectedState,
          age_group: ageGroup,
          gender: gender,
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
    setAgeGroup('');
    setGender('');
    setSelectedSymptoms([]);
  };

  if (!user) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <View style={styles.mainContainer}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>MediSentinel</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Submit Symptom Report</Text>
          <Text style={styles.subtitle}>Reporting for: {user.village}</Text>

          <View style={styles.locationAssignmentCard}>
            <Text style={styles.cardTitle}>Location Assignment</Text>
            <View style={styles.locationRow}>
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
            </View>

            {places.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={styles.labelSmall}>Select Village/Locality</Text>
                <View style={styles.pickerContainer}>
                  {places.map((place, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={[styles.pickerItem, selectedLocality === place.Name && styles.pickerItemSelected]}
                      onPress={() => setSelectedLocality(place.Name)}
                    >
                      <Text style={selectedLocality === place.Name ? styles.pickerItemTextSelected : {}}>{place.Name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
            {places.length === 0 && pincode.length === 6 && (
              <View style={{ marginTop: 12 }}>
                 <TextInput
                  style={[styles.input, { backgroundColor: 'white', marginBottom: 0 }]}
                  placeholder="Manually enter Locality/Village"
                  value={selectedLocality}
                  onChangeText={setSelectedLocality}
                />
              </View>
            )}
          </View>

          <Text style={styles.label}>Patient Age Group</Text>
          <View style={styles.row}>
            {['0-5', '6-14', '15-59', '60+'].map(age => (
              <TouchableOpacity 
                key={age} 
                style={[styles.chip, ageGroup === age && styles.chipSelected]}
                onPress={() => setAgeGroup(age)}
              >
                <Text style={[styles.chipText, ageGroup === age && styles.chipTextSelected]}>{age}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Patient Gender</Text>
          <View style={styles.row}>
            {['Male', 'Female', 'Other'].map(g => (
              <TouchableOpacity 
                key={g} 
                style={[styles.chip, gender === g && styles.chipSelected]}
                onPress={() => setGender(g)}
              >
                <Text style={[styles.chipText, gender === g && styles.chipTextSelected]}>{g}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Symptoms (Select all that apply)</Text>
          <View style={styles.symptomsContainer}>
            {SYMPTOMS.map(symptom => {
              const isSelected = selectedSymptoms.includes(symptom);
              return (
                <TouchableOpacity 
                  key={symptom} 
                  style={[styles.symptomChip, isSelected && styles.symptomChipSelected]}
                  onPress={() => toggleSymptom(symptom)}
                >
                  <Text style={[styles.symptomChipText, isSelected && styles.symptomChipTextSelected]}>
                    {isSelected ? '✓ ' : ''}{symptom}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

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
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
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
});

