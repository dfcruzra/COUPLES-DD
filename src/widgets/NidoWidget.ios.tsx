import { HStack, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetData } from './types';

// Todo debe vivir DENTRO de la función: corre en un runtime aislado (sin imports ni constantes de módulo).
const NidoWidget = (p: WidgetData, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const bg = dark ? '#2C3036' : '#FAF8F5';
  const fg = dark ? '#FAF8F5' : '#2C3036';
  const muted = dark ? '#B8CCE0' : '#6E7580';
  const small = env.widgetFamily === 'systemSmall';
  return (
    <VStack spacing={4} alignment="leading" modifiers={[padding({ all: 4 }), containerBackground(bg, 'widget')]}>
      <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(fg)]}>{`Hoy ${p.todayEmoji} ${p.today}`}</Text>
      <Text modifiers={[font({ size: 13 }), foregroundStyle(muted)]}>{`Mañana ${p.tomorrowEmoji} ${p.tomorrow}`}</Text>
      <Text modifiers={[font({ size: 13 }), foregroundStyle(fg)]}>{`Tú: ${p.mine}`}</Text>
      {small ? null : <Text modifiers={[font({ size: 13 }), foregroundStyle(fg)]}>{`${p.partnerName}: ${p.partner}`}</Text>}
      {p.calm ? <Text modifiers={[font({ size: 12 }), foregroundStyle('#6E9B6A')]}>{`🌿 ${p.calm}`}</Text> : null}
      {small || !p.msg ? null : <HStack><Text modifiers={[font({ size: 12 }), foregroundStyle('#C97B84')]}>{`🤍 ${p.msg}`}</Text></HStack>}
    </VStack>
  );
};

export default createWidget('NidoWidget', NidoWidget);
