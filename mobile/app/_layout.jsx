import React, { useEffect } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function Layout() {
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      // 1. Inject Tailwind CDN Script
      if (!document.getElementById('tailwind-cdn-script')) {
        const script = document.createElement('script');
        script.id = 'tailwind-cdn-script';
        script.src = 'https://cdn.tailwindcss.com?plugins=forms,container-queries';
        script.onload = () => {
          if (window.tailwind) {
            window.tailwind.config = {
              darkMode: 'class',
              theme: {
                extend: {
                  colors: {
                    aegis: {
                      bg: '#070A12',
                      bgSecondary: '#0B1020',
                      surface: '#111827',
                      surfaceSubtle: '#151B2B',
                      border: 'rgba(255, 255, 255, 0.08)',
                      textPrimary: '#F8FAFC',
                      textSecondary: '#94A3B8',
                      primary: '#2563EB',
                      accentSky: '#38BDF8',
                      success: '#34D399',
                      warning: '#F59E0B',
                      critical: '#F87171'
                    }
                  }
                }
              }
            };
          }
        };
        document.head.appendChild(script);
      }

      // 2. Inject Google Fonts
      if (!document.getElementById('aegis-google-fonts')) {
        const link = document.createElement('link');
        link.id = 'aegis-google-fonts';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap';
        document.head.appendChild(link);
      }

      // 3. Inject AEGIS Dark Theme CSS
      if (!document.getElementById('aegis-global-styles')) {
        const style = document.createElement('style');
        style.id = 'aegis-global-styles';
        style.innerHTML = `
          html, body, #root {
            background-color: #070A12 !important;
            color: #F8FAFC !important;
            font-family: 'Inter', sans-serif !important;
            min-height: 100vh;
            margin: 0;
            padding: 0;
          }
          .aegis-card {
            background-color: #111827;
            border: 1px solid rgba(255, 255, 255, 0.08);
            transition: transform 180ms ease, border-color 180ms ease, background-color 180ms ease;
          }
          .aegis-card:hover {
            border-color: rgba(255, 255, 255, 0.16);
            background-color: #151B2B;
            transform: translateY(-2px);
          }
          .btn-primary {
            background-color: #2563EB;
            color: #FFFFFF;
            transition: background-color 150ms ease, opacity 150ms ease;
          }
          .btn-primary:hover {
            background-color: #1D4ED8;
          }
          .btn-primary:active {
            background-color: #1E40AF;
          }
          ::-webkit-scrollbar {
            width: 6px;
            height: 6px;
          }
          ::-webkit-scrollbar-track {
            background: #070A12;
          }
          ::-webkit-scrollbar-thumb {
            background: #1F2937;
            border-radius: 3px;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: #374151;
          }
        `;
        document.head.appendChild(style);
      }
    }
  }, []);

  return (
    <SafeAreaProvider style={styles.container}>
      <View style={styles.container}>
        <StatusBar style="light" backgroundColor="#070A12" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: '#070A12', flex: 1 },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="immunize" />
          <Stack.Screen name="detect" />
          <Stack.Screen name="report" />
        </Stack>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070A12',
  },
});
