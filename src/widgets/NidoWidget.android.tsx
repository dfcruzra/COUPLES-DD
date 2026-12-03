import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetData } from './types';

// Todo debe vivir DENTRO de la función: corre en un runtime aislado (sin imports ni constantes de módulo).
const NidoWidget = (p: WidgetData, env: WidgetEnvironment) => {
  'widget';
  const dark = env.colorScheme === 'dark';
  const bg = dark ? '#2C3036' : '#FAF8F5';
  const fg = dark ? '#FAF8F5' : '#2C3036';
  const muted = dark ? '#B8CCE0' : '#6E7580';
  return (
    <Column modifiers={[fillMaxSize(), background(bg), paddingAll(12)]}>
      <Text color={fg} style={{ fontSize: 17, fontWeight: '700' }}>{`Hoy ${p.todayEmoji} ${p.today}`}</Text>
      <Text color={muted} style={{ fontSize: 13 }}>{`Mañana ${p.tomorrowEmoji} ${p.tomorrow}`}</Text>
      <Text color={fg} style={{ fontSize: 13 }}>{`Tú: ${p.mine}`}</Text>
      <Text color={fg} style={{ fontSize: 13 }}>{`${p.partnerName}: ${p.partner}`}</Text>
      {p.calm ? <Text color="#6E9B6A" style={{ fontSize: 12 }}>{`🌿 ${p.calm}`}</Text> : null}
      {p.msg ? <Text color="#C97B84" style={{ fontSize: 12 }}>{`🤍 ${p.msg}`}</Text> : null}
    </Column>
  );
};

export default createWidget('NidoWidget', NidoWidget);
