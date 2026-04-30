'use client';

import React from 'react';
import { Sun, Moon, Monitor, Check, Type, Languages, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AppearanceTab() {
  const [theme, setTheme] = React.useState('light');
  const [language, setLanguage] = React.useState('en');
  const [fontSize, setFontSize] = React.useState('normal');

  const themes = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  const handleThemeChange = (id: string) => {
    setTheme(id);
    toast.success(`${id.charAt(0).toUpperCase() + id.slice(1)} theme applied`);
    // Logic for next-themes would go here
  };

  const handleFontSizeChange = (size: string) => {
    setFontSize(size);
    document.documentElement.classList.remove('text-normal', 'text-large', 'text-xl');
    if (size !== 'normal') document.documentElement.classList.add(`text-${size}`);
    toast.success(`Font size set to ${size}`);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section>
        <h4 className="text-sm font-bold text-navy mb-4 flex items-center gap-2">
          <Sun className="w-4 h-4" /> Display Theme
        </h4>
        <div className="grid grid-cols-3 gap-3">
          {themes.map((t) => {
            const Icon = t.icon;
            const isSelected = theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleThemeChange(t.id)}
                className={`flex flex-col items-center gap-3 p-4 rounded-2xl border-2 transition-all ${
                  isSelected 
                    ? 'border-saffron bg-saffron/5 ring-1 ring-saffron' 
                    : 'border-gray-100 hover:border-gray-200 bg-gray-50/50'
                }`}
              >
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-saffron text-white shadow-lg shadow-saffron/20' : 'bg-white text-gray-400'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-bold ${isSelected ? 'text-navy' : 'text-gray-500'}`}>{t.label}</span>
                  {isSelected && <Check className="w-3 h-3 text-saffron" />}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="pt-6 border-t border-gray-100">
        <h4 className="text-sm font-bold text-navy mb-4 flex items-center gap-2">
          <Languages className="w-4 h-4" /> Language
        </h4>
        <div className="relative">
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              toast.success('Language preferences updated');
            }}
            className="w-full appearance-none px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-saffron/50 focus:border-saffron outline-none font-medium text-navy cursor-pointer"
          >
            <option value="en">English (US)</option>
            <option value="hi">हिंदी (Hindi)</option>
          </select>
          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </section>

      <section className="pt-6 border-t border-gray-100">
        <h4 className="text-sm font-bold text-navy mb-4 flex items-center gap-2">
          <Type className="w-4 h-4" /> Text Size
        </h4>
        <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
          {[
            { id: 'normal', label: 'Normal' },
            { id: 'large', label: 'Large' },
            { id: 'xl', label: 'Extra Large' },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => handleFontSizeChange(s.id)}
              className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                fontSize === s.id 
                  ? 'bg-white text-navy shadow-sm' 
                  : 'text-gray-500 hover:text-navy'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
