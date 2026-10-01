import React from 'react';
import { View, Text, TouchableWithoutFeedback, StyleSheet } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';

interface Region {
  id: string;
  label: string;
  d: string;
}

const regions: Region[] = [
  { id: 'head', label: 'Head & Neck', d: 'M 40 20 C 40 8, 60 8, 60 20 C 60 32, 40 32, 40 20 Z M 46 30 L 54 30 L 54 40 L 46 40 Z' },
  { id: 'chest', label: 'Chest & Upper Back', d: 'M 30 40 L 70 40 C 75 40, 75 45, 75 50 L 70 70 L 30 70 L 25 50 C 25 45, 25 40, 30 40 Z' },
  { id: 'abdomen', label: 'Abdomen & Spine', d: 'M 30 72 L 70 72 L 65 105 L 35 105 Z' },
  { id: 'pelvis', label: 'Pelvis', d: 'M 35 107 L 65 107 C 70 107, 70 115, 65 125 L 50 135 L 35 125 C 30 115, 30 107, 35 107 Z' },
  { id: 'arms', label: 'Arms & Hands', d: 'M 23 45 C 15 45, 10 50, 10 80 C 10 85, 15 85, 15 80 L 20 55 L 23 45 Z M 77 45 C 85 45, 90 50, 90 80 C 90 85, 85 85, 85 80 L 80 55 L 77 45 Z' },
  { id: 'legs', label: 'Legs & Feet', d: 'M 36 127 L 48 135 L 48 180 C 48 185, 36 185, 36 180 Z M 64 127 L 52 135 L 52 180 C 52 185, 64 185, 64 180 Z' }
];

interface HumanBodySelectorProps {
  selectedRegion: string;
  onSelectRegion: (id: string) => void;
}

export default function HumanBodySelector({ selectedRegion, onSelectRegion }: HumanBodySelectorProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Body Region</Text>
      <Svg viewBox="0 0 100 200" width="150" height="300">
        {regions.map((region) => {
          const isSelected = selectedRegion === region.id;
          return (
            <G key={region.id}>
              {/* We use an invisible hit-slop path to make it easier to tap on mobile */}
              <Path 
                d={region.d} 
                fill={isSelected ? '#3b82f6' : '#e2e8f0'} 
                stroke={isSelected ? '#1d4ed8' : '#94a3b8'}
                strokeWidth={isSelected ? "3" : "2"}
                onPress={() => onSelectRegion(region.id)}
              />
            </G>
          );
        })}
      </Svg>
      {selectedRegion && (
        <View style={styles.labelContainer}>
          <Text style={styles.labelText}>
            {regions.find((r) => r.id === selectedRegion)?.label}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 16,
  },
  labelContainer: {
    marginTop: 16,
    backgroundColor: '#dbeafe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  labelText: {
    color: '#1e40af',
    fontWeight: '600',
    fontSize: 14,
  },
});
