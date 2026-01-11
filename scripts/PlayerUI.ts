// import { eventRegistry } from 'EventManager';
import * as hz from 'horizon/core';
import * as ui from 'horizon/ui';
import { formatNumberShort } from 'MoneyGeneratorUpdater';
import { generateUniqueID } from 'PlayerBaseStore';

export enum Warning {
  INVENTORY_FULL,
  NO_MONEY,
  SOMEONE_STEALING
}

const playerMoneyChangedEvent = new hz.NetworkEvent<{ base_name: string, player_money: number }>('playerMoneyChangedEvent');
const warning = new hz.NetworkEvent<{type: Warning}>('warning');

class PlayerUI extends ui.UIComponent<typeof PlayerUI> {
  static propsDefinition = { base: { type: hz.PropTypes.Entity } };

  private money = new ui.Binding(`$30,000`);
  private money_n: number = 0;
  private money_changes = new ui.Binding<{ id: string, prop: ui.UINode<ui.TextProps> }[]>([]);
  private warnings = new ui.Binding<{ id: string, prop: ui.UINode<ui.TextProps> }[]>([]);
  private warnings_text = new Map<Warning, {message: string, color: hz.Color}>([
    [Warning.INVENTORY_FULL, {message: 'Your inventory is full.', color: hz.Color.red}], 
    [Warning.NO_MONEY, {message: "You don't have enough money.", color: hz.Color.red}],
    [Warning.SOMEONE_STEALING, {message: "Someone is STEALING you!!", color: hz.Color.white}],
  ]);

  private first_time: boolean = true;

  initializeUI() {
    if (this.world.getServerPlayer() === this.entity.owner.get()) return ui.View({});

    this.connectNetworkEvent(
      this.entity.owner.get(),
      warning,
      (data) => {
        // fade out animation (I should have put it into a method):
        this.warnings.set((bindings) => {
          const opacity = new ui.AnimatedBinding(1.0);
          bindings.push({ id: generateUniqueID(), prop: ui.Text({ text: this.warnings_text.get(data.type)!.message, style: { color: this.warnings_text.get(data.type)!.color, fontSize: 40, fontWeight: 'bold', textShadowOffset: [5, 5], opacity: opacity } })});
          const anim = ui.Animation.timing(0, { duration: 5000 });
          const lastItem = bindings[bindings.length - 1];
          opacity.set(anim, () => {
            const index = bindings.findIndex((value) => value.id === lastItem.id);
            bindings.splice(index, 1);
          });
          return bindings;
        });
      }
    );
    this.connectNetworkEvent(
      this.entity.owner.get(),
      playerMoneyChangedEvent,
      (data) => {
        if (this.props.base!.name.get() !== data.base_name) return;
        this.money.set(`$${formatNumberShort(data.player_money)}`);

        const diff = data.player_money - this.money_n;
        if (this.first_time || diff === 0) {
          this.money_n = data.player_money;
          this.first_time = false;
          return;
        }

        this.money_n = data.player_money;

        const color = diff > 0 ? new hz.Color(0.99, 0.79, 0.18) : new hz.Color(1, 0, 0);
        const diff_string = `${diff > 0 ? '+$' : '-$'}${formatNumberShort(Math.abs(diff))}`;

        // fade out animation
        this.money_changes.set((bindings) => {
          const opacity = new ui.AnimatedBinding(1.0);
          bindings.push({ id: generateUniqueID(), prop: ui.Text({ text: diff_string, style: { color: color, fontSize: 30, fontWeight: 'bold', textShadowOffset: [5, 5], opacity: opacity } })});
          const anim = ui.Animation.timing(0, { duration: 5000 });
          const lastItem = bindings[bindings.length - 1];
          opacity.set(anim, () => {
            const index = bindings.findIndex((value) => value.id === lastItem.id);
            bindings.splice(index, 1);
          });
          return bindings;
        });
      }
    );

    return ui.View({
      children: [
        // MONEY 
        // FRIEND BOOST <-- only decoration tho
        ui.View({
          children: [
            ui.DynamicList({
              data: this.money_changes, renderItem: (item) => item.prop, style: { flexDirection: 'column' }
            }),
            ui.Text({ text: this.money, style: { color: new hz.Color(0.99, 0.79, 0.18), fontSize: 50, fontWeight: 'bold', textShadowOffset: [5, 5] } }),
            ui.Text({ text: 'Friend Boost: +0%', style: { color: new hz.Color(1, 1, 1), fontSize: 20, fontWeight: 'bold', textShadowOffset: [4, 4] } })
          ],
          style: { height: '100%', width: '30%', justifyContent: 'flex-end', padding: 50 }
        }),
        // WARNINGS
        ui.View({
          children: [
            ui.DynamicList({
              data: this.warnings, renderItem: (item) => item.prop, style: { flexDirection: 'column' }
            }),
          ],
          style: { height: '100%', width: '80%', justifyContent: 'flex-end', padding: 50 }
        }),
      ],
      style: {width: '100%', height: '100%', flexDirection: 'row'}
    });
  }
}
hz.Component.register(PlayerUI);