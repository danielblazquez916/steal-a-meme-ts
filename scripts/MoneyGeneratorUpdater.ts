import * as hz from 'horizon/core';
import { StandInfo } from 'StandUpdater';
import { PBS } from 'PlayerBaseStore';
import { MemeState } from 'MemeState';

const playerMoneyChangedEvent = new hz.NetworkEvent<{ base_name: string, player_money: number }>('playerMoneyChangedEvent');
const MemeIsPlacedEvent = new hz.LocalEvent<{ standInfo?: StandInfo }>('MemeIsPlacedEvent');
const destroyMemeEvent = new hz.LocalEvent<{ purchase_id: string, base_name: string }>('destroyMemeEvent');

const playerRegisteredEvent = new hz.LocalEvent<{ player: hz.Player, base_name: string }>('playerRegisteredEvent');

const sellFinishedEvent = new hz.NetworkEvent<{ meme: { id: string } }>('sellFinishedEvent');

const clearMemeIdEvent = new hz.NetworkEvent<{}>('clearMemeIdEvent');

// funcion global para acortar el valor del dinero (hecha por mi btw):
export function formatNumberShort(num: number): string {
  const units = [
    { v: 1_000_000_000_000, s: 'T' },
    { v: 1_000_000_000, s: 'B' },
    { v: 1_000_000, s: 'M' },
    { v: 1_000, s: 'K' },
  ];

  for (const { v, s } of units) {
    if (num >= v) {
      const value = Math.floor((num / v) * 100) / 100;
      return `${value}${s}`;
    }
  }

  return `${num}`;
}

class MoneyGeneratorUpdater extends hz.Component<typeof MoneyGeneratorUpdater> {
  static propsDefinition = { base: { type: hz.PropTypes.Entity }, collectText: { type: hz.PropTypes.Entity }, stolenText: { type: hz.PropTypes.Entity }, stand: { type: hz.PropTypes.Entity } };

  private standInfo?: StandInfo;
  private intervalID?: number;

  preStart(): void {
    this.connectLocalEvent(
      this.props.base!,
      playerRegisteredEvent,
      (data) => {
        this.connectNetworkEvent(data.player, sellFinishedEvent, (data) => {
          const component = this.standInfo?.meme?.getComponents<MemeState>().find(value => value instanceof MemeState);
          if (!component) return;

          if(component.id! !== data.meme.id || component.stolen) return;

          this.sendNetworkEvent(this.entity.parent.get()!, clearMemeIdEvent, {});
          this.sendLocalEvent(this.props.base!, destroyMemeEvent, { purchase_id: component.id!, base_name: PBS.playerMap.get(component.player!)!.base_name! });

          // adding the money ig
          PBS.playerMap.get(component.player!)!.money += component.price / 2;
          this.sendNetworkEvent(component.player!, playerMoneyChangedEvent, { base_name: PBS.playerMap.get(component.player!)!.base_name, player_money: PBS.playerMap.get(component.player!)!.money });
        });
      }
    );

    this.connectLocalBroadcastEvent(MemeIsPlacedEvent,
      (data) => {
        if (this.props.stand!.id !== data.standInfo?.stand.id) return;
        this.standInfo = data.standInfo;

        const cT = this.props.collectText!.as(hz.TextGizmo);
        cT.visible.set(true);

        this.restart();
      }
    );
  }

  default() {
    const cT = this.props.collectText!.as(hz.TextGizmo);
    cT.visible.set(false);

    const sT = this.props.stolenText!.as(hz.TextGizmo);
    sT.visible.set(false);

    if (this.intervalID) this.async.clearInterval(this.intervalID);

    cT.text.set(`Collect\n$0`);
  }

  restart = () => {
    if (this.intervalID) this.async.clearInterval(this.intervalID);

    const meme = this.standInfo!.meme!;
    const cT = this.props.collectText!.as(hz.TextGizmo);
    const component = meme.getComponents<MemeState>().find(value => value instanceof MemeState)!;

    cT.text.set(`Collect\n$${formatNumberShort(component.money_generated)}`);

    this.intervalID = this.async.setInterval(() => {
      if (this.standInfo!.meme === undefined) {
        this.default();
        return;
      }
      component.money_generated += component.money_per_second;
      cT.text.set(`Collect\n$${formatNumberShort(component.money_generated)}`);
    }, 1000);
  }

  start() {
    /*
    this.connectCodeBlockEvent(this.entity,
      hz.CodeBlockEvents.OnPlayerExitTrigger,
      (player) => {
        const component = this.standInfo?.meme?.getComponents<MemeMovement>()[0];
        if (!component || component.player?.id !== player.id) return;

        if(this.latest_token_id) tokenManager.delete(this.latest_token_id);

        this.sendNetworkEvent(player, eventRegistry.get({ name: 'connectInputEvent', create: () => new hz.NetworkEvent<{ connected: boolean }>('connectInputEvent') })!, { connected: false });

        // eliminamos el último token de Input:
        // const index = this.tokens.findIndex(value => (value.meme.id === component.id! && value.action === Action.PENDING_INPUT));
        // this.tokens.splice(index, 1);
      }
    );*/
    this.connectCodeBlockEvent(this.entity,
      hz.CodeBlockEvents.OnPlayerEnterTrigger,
      (player) => {
        const component = this.standInfo?.meme?.getComponents<MemeState>().find(value => value instanceof MemeState)!;
        if (!component || component.player?.id !== player.id || component.stolen) return;

        // const token: Token = { token: generateUniqueID(), meme: { id: component.id!, name: component.name!, price: component.price }, action: Action.PENDING_INPUT };
        // this.tokens.push(token);
        /*
        const id_generated = generateUniqueID();
        const token = tokenManager.create<{token_id: string, meme: {id: string, name: string, price: number}}>(id_generated, {data: {token_id: id_generated, meme: {id: component.id!, name: component.name!, price: component.price}}, action: 'pending_input'});
        if(!token) return;
        this.sendNetworkEvent(player, eventRegistry.get({ name: 'connectInputEvent', create: () => new hz.NetworkEvent<{ connected: boolean, token_id?: string}>('connectInputEvent') })!, { connected: true, token_id: id_generated });
        */

        PBS.playerMap.get(player)!.money += component.money_generated;
        component.money_generated = 0;

        this.sendNetworkEvent(player, playerMoneyChangedEvent, { base_name: PBS.playerMap.get(player)!.base_name, player_money: PBS.playerMap.get(player)!.money });

        this.restart();
      }
    );
  }
}
hz.Component.register(MoneyGeneratorUpdater);