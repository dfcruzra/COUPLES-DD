import Constants from 'expo-constants';
import { Linking } from 'react-native';
import { Btn, Card, H2, Muted, P, Screen } from '../../components/ui';

export default function About() {
  return <Screen scroll noTop>
    <Card>
      <H2>COUPLES 🤍</H2>
      <P>Diseñado y desarrollado por Daniel Cruz.</P>
      <Muted>Daniel Fernando Cruz Rangel · Desarrollador de software y estudiante de Ingeniería de Sistemas.</Muted>
      <P>NovaWeb Studio.</P>
      <P>Desde Colombia, para el mundo.</P>
      <Muted>NOVAWEB STUDIO | DIGITAL EXPERIENCES</Muted>
      <Btn kind="mist" label="NovaWeb Studio en Facebook" onPress={() => Linking.openURL('https://www.facebook.com/novawebstudio.dcruz')} />
      <Muted>Versión {Constants.expoConfig?.version ?? '1.0.0'} · © NovaWeb Studio. Todos los derechos reservados.</Muted>
    </Card>
    <Card>
      <H2>Para Dayis</H2>
      <P>Para Dayis, mi Prince. Porque algunas historias merecen un lugar propio, donde cada pequeño momento pueda quedarse para siempre. COUPLES nació pensando en nosotros. 🤍</P>
    </Card>
  </Screen>;
}
