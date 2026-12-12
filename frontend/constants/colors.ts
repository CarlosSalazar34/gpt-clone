import { useColorScheme } from 'react-native';

const light = {
  background: '#FFFFFF', surface: '#F8F8F8', selected: '#EBEBEB', border: '#E4E4E4',
  text: '#101010', secondary: '#656565', muted: '#787878', inverse: '#FFFFFF', error: '#AE342D',
};
const dark: typeof light = {
  background: '#101010', surface: '#1C1C1C', selected: '#303030', border: '#343434',
  text: '#F5F5F5', secondary: '#B9B9B9', muted: '#A0A0A0', inverse: '#111111', error: '#FFA49C',
};

export const useColors = () => useColorScheme() === 'dark' ? dark : light;
