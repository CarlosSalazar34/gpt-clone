import { Easing, FadeIn, FadeInDown, FadeInUp, LinearTransition, ReduceMotion, SlideInLeft } from 'react-native-reanimated';

const ease = Easing.out(Easing.cubic);
export const screenIn = FadeIn.duration(170).reduceMotion(ReduceMotion.System);
export const messageIn = FadeInDown.withInitialValues({ transform: [{ translateY: 8 }] }).duration(210).easing(ease).reduceMotion(ReduceMotion.System);
export const toolsIn = FadeInUp.withInitialValues({ transform: [{ translateY: -4 }] }).duration(160).reduceMotion(ReduceMotion.System);
export const drawerIn = SlideInLeft.duration(255).easing(ease).reduceMotion(ReduceMotion.System);
export const resize = LinearTransition.duration(180).easing(ease).reduceMotion(ReduceMotion.System);
