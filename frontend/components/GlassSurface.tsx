import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useColors } from '../constants/colors';

const supported = Platform.OS === 'ios' && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
const GlassContext = createContext(false);

export function GlassProvider({ children }: { children: ReactNode }) {
  const [opaque, setOpaque] = useState(true);
  useEffect(() => {
    if (!supported) return;
    let mounted = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then(value => { if (mounted) setOpaque(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setOpaque);
    return () => { mounted = false; subscription.remove(); };
  }, []);
  return <GlassContext.Provider value={supported && !opaque}>{children}</GlassContext.Provider>;
}

export function GlassSurface({ radius, interactive = false, style, children, ...props }: ViewProps & { radius: number; interactive?: boolean }) {
  const glass = useContext(GlassContext);
  const c = useColors();
  if (glass) return <GlassView {...props} style={[style, { borderRadius: radius }]} glassEffectStyle="regular"
    colorScheme={c.background === '#FFFFFF' ? 'light' : 'dark'} isInteractive={interactive}>{children}</GlassView>;
  return <View {...props} style={[style, { borderRadius: radius, backgroundColor: c.background,
    borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>{children}</View>;
}
