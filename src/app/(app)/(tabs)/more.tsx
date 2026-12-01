import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { Card, H, Screen, c } from '../../../components/ui';

const items = [
  ['/tasks', '✅', 'Tareas', 'Compartidas y privadas'], ['/schedule', '🗓️', 'Horarios', 'Semana de cada uno'], ['/diary', '📔', 'Diario compartido', 'Una entrada por día'],
  ['/memories', '📖', 'Álbum de recuerdos', 'Recuerdos escritos con fecha'], ['/capsule', '💌', 'Cápsula del tiempo', 'Cartas que se abren después'], ['/plans', '💡', 'Buzón de planes', 'Citas, antojos y sueños'],
  ['/milestones', '🎉', 'Hitos', 'Aniversarios y fechas'], ['/games', '🎲', 'Juegos', 'Retos y preguntas'], ['/settings', '⚙️', 'Ajustes', 'Uniforme, notificaciones, cuenta'],
] as const;

export default function More() {
  return (
    <Screen scroll>
      <H>Más</H>
      {items.map(([href, icon, title, sub]) => (
        <Pressable key={href} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} onPress={() => router.push(href)}>
          <Card>
            <Text style={{ fontSize: 18, fontWeight: '700', color: c.text }}>{icon} {title}</Text>
            <Text style={{ color: c.muted }}>{sub}</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
