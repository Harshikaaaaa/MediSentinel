import React from 'react';

export default function HumanBodySelector({ selectedRegion, onSelectRegion }) {
  // A sleek, abstract representation of a human body using simple SVG geometry.
  const regions = [
    { id: 'head', label: 'Head & Neck', d: 'M 40 20 C 40 8, 60 8, 60 20 C 60 32, 40 32, 40 20 Z M 46 30 L 54 30 L 54 40 L 46 40 Z' },
    { id: 'chest', label: 'Chest & Upper Back', d: 'M 30 40 L 70 40 C 75 40, 75 45, 75 50 L 70 70 L 30 70 L 25 50 C 25 45, 25 40, 30 40 Z' },
    { id: 'abdomen', label: 'Abdomen & Spine', d: 'M 30 72 L 70 72 L 65 105 L 35 105 Z' },
    { id: 'pelvis', label: 'Pelvis', d: 'M 35 107 L 65 107 C 70 107, 70 115, 65 125 L 50 135 L 35 125 C 30 115, 30 107, 35 107 Z' },
    { id: 'arms', label: 'Arms & Hands', d: 'M 23 45 C 15 45, 10 50, 10 80 C 10 85, 15 85, 15 80 L 20 55 L 23 45 Z M 77 45 C 85 45, 90 50, 90 80 C 90 85, 85 85, 85 80 L 80 55 L 77 45 Z' },
    { id: 'legs', label: 'Legs & Feet', d: 'M 36 127 L 48 135 L 48 180 C 48 185, 36 185, 36 180 Z M 64 127 L 52 135 L 52 180 C 52 185, 64 185, 64 180 Z' }
  ];

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <h3 className="text-lg font-bold text-slate-700 mb-4">Select Body Region</h3>
      <svg viewBox="0 0 100 200" className="w-48 h-auto drop-shadow-md">
        {regions.map((region) => {
          const isSelected = selectedRegion === region.id;
          return (
            <g 
              key={region.id} 
              onClick={() => onSelectRegion(region.id)} 
              className="cursor-pointer transition-all duration-300"
            >
              <path 
                d={region.d} 
                className={`
                  transition-all duration-300 stroke-2
                  ${isSelected ? 'fill-blue-500 stroke-blue-700 scale-105 origin-center' : 'fill-slate-200 stroke-slate-400 hover:fill-blue-200'}
                `}
                style={{ transformOrigin: 'center' }}
              />
            </g>
          );
        })}
      </svg>
      {selectedRegion && (
        <div className="mt-4 text-center animate-in fade-in">
          <span className="bg-blue-100 text-blue-800 text-sm font-semibold px-3 py-1 rounded-full">
            {regions.find(r => r.id === selectedRegion)?.label}
          </span>
        </div>
      )}
    </div>
  );
}
