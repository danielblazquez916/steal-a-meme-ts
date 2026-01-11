import * as ui from 'horizon/ui';
import * as hz from 'horizon/core'
import { MemeState } from 'MemeState';
import { formatNumberShort } from 'MoneyGeneratorUpdater';

const memeTextEvent = new hz.LocalEvent<{ meme_id: bigint, data: MemeState }>('memeTextEvent');
const memeSpawned = new hz.LocalEvent<{}>('MemeSpawned');

class MemeUI extends ui.UIComponent<typeof MemeUI> {
  static propsDefinition = {meme: { type: hz.PropTypes.Entity }};

  private mPS = new ui.Binding<number>(0);
  private price = new ui.Binding<number>(0);
  private name = new ui.Binding<string>('nameless');

  initializeUI(): ui.UINode {
    return ui.View({
      children: [
        ui.Text({ text: this.name, style: { color: new hz.Color(1,1,1), fontSize: 100, fontWeight: 'bold', textAlign: 'center', width: '100%', textShadowOffset: [5, 5] } }),
        ui.Text({ text: this.mPS.derive(value => `$${formatNumberShort(value)}/s`), style: { color: new hz.Color(1, 1, 0), fontSize: 100, fontWeight: 'bold', textShadowOffset: [4, 4] } }),
        ui.Text({ text: this.price.derive(value => `$${formatNumberShort(value)}`), style: { color: new hz.Color(0, 1, 0), fontSize: 100, fontWeight: 'bold', textShadowOffset: [4, 4] } }),
      ],
      style: {
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
      }
    });
  }

  init() {
    const component = this.props.meme!.getComponents<MemeState>().find(value => value instanceof MemeState)!;

    this.mPS.set(component.money_per_second);
    this.price.set(component.price);
    this.name.set(component.name!);
  }

  start() {
    this.connectLocalEvent(this.props.meme!, memeSpawned, () => {
      this.init();
    });
    this.connectLocalEvent(this.props.meme!, memeTextEvent, (data) => {
      const component = data.data;

      this.mPS.set(component.money_per_second);
      this.price.set(component.price);
      this.name.set(component.name!);
    });
  }
}
ui.UIComponent.register(MemeUI);