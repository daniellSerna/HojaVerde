import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import type { HostInstance, StyleProp, ViewStyle } from 'react-native';
import {
  PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ScrollRevealContext } from './scrollRevealContext';
import { colors } from '../theme';

export function ScrollReveal({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const controller = useContext(ScrollRevealContext);
  const viewRef = useRef<HostInstance>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(14));
  const [isVisible, setIsVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {
        if (active) setReduceMotion(false);
      });

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!controller || !view) return;
    return controller.register(view, () => setIsVisible(true));
  }, [controller]);

  useEffect(() => {
    if (!isVisible || reduceMotion === null) return;
    if (reduceMotion) {
      opacity.stopAnimation();
      translateY.stopAnimation();
      opacity.setValue(1);
      translateY.setValue(0);
      hasAnimated.current = true;
      return;
    }
    if (hasAnimated.current) return;
    hasAnimated.current = true;

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        useNativeDriver: true,
      }),
    ]).start();
  }, [isVisible, opacity, reduceMotion, translateY]);

  return (
    <Animated.View
      ref={viewRef}
      onLayout={() => controller?.refresh()}
      style={[
        styles.card,
        style,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.045,
    shadowRadius: 12,
    elevation: 1,
  },
});
