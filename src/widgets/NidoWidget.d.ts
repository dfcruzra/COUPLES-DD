import type { WidgetData } from './types';
declare const NidoWidget: {
  updateSnapshot(props: WidgetData): void;
  updateTimeline(entries: { date: Date; props: WidgetData }[]): void;
  reload(): void;
};
export default NidoWidget;
