import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';
import { useWorkspace } from '../../../lib/couple';
import { Card, H, Screen, c } from '../../../components/ui';

const items = [
  ['/tasks', '✅', 'Tareas', 'Compartidas y privadas'], ['/schedule', '🗓️', 'Horarios', 'Semana de cada uno'], ['/diary', '📔', 'Diario compartido', 'Una entrada por día'],
  ['/memories', '📖', 'Álbum de recuerdos', 'Recuerdos escritos con fecha'], ['/capsule', '💌', 'Cápsula del tiempo', 'Cartas que se abren después'], ['/plans', '💡', 'Buzón de planes', 'Citas, antojos y sueños'],
  ['/milestones', '🎉', 'Hitos', 'Aniversarios y fechas'], ['/games', '🎲', 'Juegos', 'Retos y preguntas'], ['/settings', '⚙️', 'Ajustes', 'Uniforme, notificaciones, cuenta'], ['/about', '🤍', 'Acerca de COUPLES', 'Créditos y versión'],
] as const;

export default function More() {
  const { personal } = useWorkspace();
  return (
    <Screen scroll>
      <H>Más</H>
      {personal && <Pressable accessibilityRole="button" onPress={() => router.navigate('/pair')}>
        <Card><Text style={{ color: c.text, fontWeight: '700' }}>Vinculación</Text><Text style={{ color: c.muted }}>Chat, pulsos, bosque y juegos están disponibles en el espacio compartido.</Text></Card>
      </Pressable>}
      {items.filter(([path]) => !personal || path !== '/games').map(([href, icon, title, sub]) => (
        <Pressable key={href} accessibilityRole="button" accessibilityLabel={`${title}. ${sub}`} onPress={() => router.push(href)}>
          <Card>
            <Text style={{ fontSize: 18, fontWeight: '700', color: c.text }}>{icon} {personal && href === '/diary' ? 'Diario personal' : title}</Text>
            <Text style={{ color: c.muted }}>{personal && (href === '/tasks' || href === '/schedule') ? 'Solo para ti' : sub}</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
