import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { COLORS } from '../utils/theme';

interface BharatVoteLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'full' | 'mark';
  tone?: 'dark' | 'light';
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: { icon: 28, title: 17, sub: 10 },
  md: { icon: 44, title: 22, sub: 11 },
  lg: { icon: 76, title: 30, sub: 12 },
};

export const BharatVoteLogo: React.FC<BharatVoteLogoProps> = ({
  size = 'md',
  variant = 'full',
  tone = 'dark',
  showTagline = false,
}) => {
  const dims = SIZE_MAP[size];
  const isLightText = tone === 'light';

  return (
    <View style={[styles.wrap, size === 'lg' && styles.wrapVertical]}>
      <Svg width={dims.icon} height={dims.icon} viewBox="0 0 120 120" fill="none">
        <Rect x="6" y="6" width="108" height="108" rx="28" fill="#142B4A" />
        {/* Ballot paper entering slot */}
        <Rect
          x="43"
          y="20"
          width="34"
          height="26"
          rx="5"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="2"
        />
        <Path
          d="M52 33L57.5 38.5L68.5 27.5"
          stroke="#138808"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Ballot slot */}
        <Rect x="37" y="43" width="46" height="6" rx="3" fill="#0B192E" />
        {/* Ballot box body */}
        <Rect x="25" y="51" width="70" height="45" rx="10" fill="#FFFFFF" />
        {/* Subtle tricolor ribbon */}
        <Rect x="25" y="51" width="23.3" height="5" fill="#FF9933" />
        <Rect x="48.3" y="51" width="23.4" height="5" fill="#F1F5F9" />
        <Rect x="71.7" y="51" width="23.3" height="5" fill="#138808" />
        {/* Ballot seal checkmark */}
        <Circle cx="60" cy="75" r="12" fill="#142B4A" />
        <Path
          d="M54.5 75L58.5 79L66 71"
          stroke="#FF9933"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>

      {variant === 'full' && (
        <View style={size === 'lg' ? styles.textCenter : styles.textLeft}>
          <Text
            style={[
              styles.wordmark,
              { fontSize: dims.title, color: isLightText ? COLORS.white : COLORS.navy },
            ]}
          >
            Bharat<Text style={{ color: COLORS.saffron }}>Vote</Text>
          </Text>
          {showTagline && (
            <Text
              style={[
                styles.tagline,
                { fontSize: dims.sub, color: isLightText ? '#CBD5E1' : COLORS.textMuted },
              ]}
            >
              Digital Election Simulation
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wrapVertical: {
    flexDirection: 'column',
    gap: 12,
  },
  textLeft: {
    justifyContent: 'center',
  },
  textCenter: {
    alignItems: 'center',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  tagline: {
    fontWeight: '600',
    marginTop: 2,
  },
});
