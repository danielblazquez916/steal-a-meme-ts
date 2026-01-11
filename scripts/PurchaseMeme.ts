import * as hz from 'horizon/core';
import {PBS} from 'PlayerBaseStore';
import { SaveMeme } from 'SaveMeme';
import { StandUpdater } from 'StandUpdater';
import { Warning } from 'PlayerUI';
import { MemeState } from 'MemeState';

const playerMoneyChangedEvent = new hz.NetworkEvent<{base_name: string, player_money: number}>('playerMoneyChangedEvent');
const PurchaseEvent = new hz.LocalEvent<{destination: hz.Vec3, meme_id: bigint}>('PurchaseEvent');
const memeTextEvent = new hz.LocalEvent<{meme_id: bigint, data: MemeState}>('memeTextEvent');
const warning = new hz.NetworkEvent<{type: Warning}>('warning');

class PurchaseMeme extends hz.Component<typeof PurchaseMeme> {
  static propsDefinition = {meme: {type: hz.PropTypes.Entity}};

  sendPurchaseEvent = (destination: hz.Vec3) => {
    this.sendLocalEvent(this.props.meme!, PurchaseEvent, { destination: destination, meme_id: this.props.meme!.id });
  }

  savePlayerPurchase(player: hz.Player) {
    const meme = this.props.meme!;
    meme.getComponents<MemeState>().find(value => value instanceof MemeState)!.player = player;
  }

  moneyValidation(player: hz.Player): boolean {
    const price = this.props.meme!.getComponents<MemeState>().find(value => value instanceof MemeState)!.price;
    let playerMoney = PBS.playerMap.get(player)!.money;
    if(price > playerMoney) return false;

    PBS.playerMap.get(player)!.money -= price;
    this.sendNetworkEvent(player, playerMoneyChangedEvent, { base_name: PBS.playerMap.get(player)!.base_name, player_money: PBS.playerMap.get(player)!.money });
  
    return true;
  }

  cleanLastPlayerPurchase() {
    const meme = this.props.meme!;
    const player = meme.getComponents<MemeState>().find(value => value instanceof MemeState)!.player;
    if(!player) return;
    const rec_zone = this.world.findEntity(PBS.playerMap.get(player)!.base_name)!.children.get().find(entity => entity.tags.contains('rec_zone'))!;
    rec_zone.getComponents<SaveMeme>()[0].purchase.quantity--;
  }

  start() {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerEnterTrigger,
      (player) => {
        const component = this.props.meme!.getComponents<MemeState>().find(value => value instanceof MemeState)!;

        if(component.player?.name.get() === player.name.get() || component.obtained) return;

        const base = this.world.findEntity(PBS.playerMap.get(player)!.base_name)!;
        const rec_zone = base.children.get().find(entity => entity.tags.contains('rec_zone'))!;
        
        const stands = this.world.findEntity(base.name.get())!.children.get().find(ent => ent.tags.contains('stands'))!;
        const comp = stands.getComponents<StandUpdater>()[0];

        if(comp.getOccupiedInventoryLength()+rec_zone.getComponents<SaveMeme>()[0].purchase.quantity >= comp.getMaxInventoryLimit()) {
          this.sendNetworkEvent(player, warning, { type: Warning.INVENTORY_FULL });
          return;
        }

        if(!this.moneyValidation(player)) {
          this.sendNetworkEvent(player, warning, { type: Warning.NO_MONEY });
          return;
        }
        
        rec_zone.getComponents<SaveMeme>()[0].purchase.quantity++;

        this.cleanLastPlayerPurchase();

        this.savePlayerPurchase(player);
        this.sendPurchaseEvent(rec_zone.position.get());

        component.price += (component.price/2);

        this.sendLocalEvent(this.props.meme!, memeTextEvent, { meme_id: this.props.meme!.id, data: component });

        console.log(`El jugador ${player.name.get()} ha comprado un meme.`);
      }
    );
  }
}
hz.Component.register(PurchaseMeme);