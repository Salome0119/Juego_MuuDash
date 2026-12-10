import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DEBUG_LEVELS } from '../../constants/debug';

interface DebugLevelSelectorProps {
  onSelectLevel: (level: number) => void;
  inline?: boolean;
}

export const DebugLevelSelector: React.FC<DebugLevelSelectorProps> = ({
  onSelectLevel,
  inline = false,
}) => {
  const [expanded, setExpanded] = useState(false);
  const insets = useSafeAreaInsets();

  const levelButtons = (
    <View style={styles.row}>
      {DEBUG_LEVELS.map((level) => (
        <Pressable
          key={level}
          accessibilityRole="button"
          accessibilityLabel={`Ir al nivel ${level}`}
          onPress={() => onSelectLevel(level)}
          style={({ pressed }) => [
            styles.levelButton,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.levelButtonText}>N{level}</Text>
        </Pressable>
      ))}
    </View>
  );

  if (inline) {
    return levelButtons;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.overlay,
        { top: insets.top + 6, left: insets.left, right: insets.right },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          expanded
            ? 'Ocultar selector de niveles'
            : 'Mostrar selector de niveles'
        }
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [
          styles.toggleButton,
          pressed && styles.buttonPressed,
        ]}
      >
        <Text style={styles.toggleText}>{expanded ? '✕ DEV' : '⚙ DEV'}</Text>
      </Pressable>

      {expanded && (
        <View style={styles.menu}>
          <Text style={styles.menuLabel}>IR A NIVEL</Text>
          {levelButtons}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 1000,
    elevation: 1000,
  },
  toggleButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  toggleText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  menu: {
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    alignItems: 'center',
  },
  menuLabel: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  levelButton: {
    minWidth: 38,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffffff',
    backgroundColor: '#f48c06',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
  buttonPressed: {
    opacity: 0.6,
  },
});
