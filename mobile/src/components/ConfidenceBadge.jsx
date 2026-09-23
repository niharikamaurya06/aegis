import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

export default function ConfidenceBadge({ band = 'Low likelihood of AI editing', score }) {
  let badgeStyle = styles.lowBadge;
  let textStyle = styles.lowText;
  let icon = '✓';

  const bandLower = band.toLowerCase();
  if (bandLower.includes('high')) {
    badgeStyle = styles.highBadge;
    textStyle = styles.highText;
    icon = '⚠';
  } else if (bandLower.includes('moderate') || bandLower.includes('medium')) {
    badgeStyle = styles.modBadge;
    textStyle = styles.modText;
    icon = 'ℹ';
  }

  return (
    <View style={styles.container}>
      <View style={[styles.badge, badgeStyle]}>
        <Text style={[styles.icon, textStyle]}>{icon}</Text>
        <Text style={[styles.text, textStyle]}>{band}</Text>
      </View>
      <Text style={styles.disclaimerNote}>
        Est. Likelihood Score: {score ? `${(score * 100).toFixed(0)}%` : 'Categorized band'} (Statistical estimate, not absolute guarantee)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: SPACING.xs,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  icon: {
    marginRight: 6,
    fontSize: 13,
    fontWeight: '700',
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
  },
  lowBadge: {
    backgroundColor: COLORS.successLight,
    borderColor: COLORS.successBorder,
  },
  lowText: {
    color: COLORS.success,
  },
  modBadge: {
    backgroundColor: COLORS.warningLight,
    borderColor: COLORS.warningBorder,
  },
  modText: {
    color: COLORS.warning,
  },
  highBadge: {
    backgroundColor: COLORS.dangerLight,
    borderColor: COLORS.dangerBorder,
  },
  highText: {
    color: COLORS.danger,
  },
  disclaimerNote: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 6,
    fontStyle: 'italic',
  }
});
