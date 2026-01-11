import * as hz from 'horizon/core';
import { PBS, Inventory } from 'PlayerBaseStore';
import { MM } from 'MemeManager';
import { MemeState } from 'MemeState';

const saveMemeEvent = new hz.LocalEvent<{ meme: hz.Entity, base_name: string, purchase: {quantity: number} }>('saveMemeEvent');
const playerUnregisteredEvent = new hz.LocalEvent<{ base_name: string }>('playerUnregisteredEvent');
const MemeIsPlacedEvent = new hz.LocalEvent<{ standInfo?: StandInfo }>('MemeIsPlacedEvent');
const destroyMemeEvent = new hz.LocalEvent<{ purchase_id: string, base_name: string }>('destroyMemeEvent');
const inventoryUpdateEvent = new hz.LocalEvent<{ inventory: Inventory[], player: hz.Player }>('inventoryUpdateEvent');
const memeTextEvent = new hz.LocalEvent<{meme_id: bigint, data: MemeState}>('memeTextEvent');
const playerRegisteredEvent = new hz.LocalEvent<{ player: hz.Player, base_name: string }>('playerRegisteredEvent');

const saveMemeInfoClient = new hz.NetworkEvent<{ info: {id: string, name: string, price: number} }>('saveMemeInfoClient');

export type StandInfo = {
  stand: hz.Entity,
  meme?: hz.Entity
}

export class StandUpdater extends hz.Component<typeof StandUpdater> {
  static propsDefinition = { base: { type: hz.PropTypes.Entity } };

  stands?: StandInfo[];
  private playerAssociated?: hz.Player;
  private purchase?: {quantity: number};

  initialize() {
    this.stands = [];
    this.entity.children.get().forEach(entity => {
      this.stands!.push({ stand: entity });
    });
  }

  preStart(): void {
    this.initialize();
  }

  getMaxInventoryLimit(): number {
    return this.stands!.length;
  }

  getOccupiedInventoryLength() {
    let size = 0;
    this.stands!.forEach(stand => {
      if(stand.meme) size++;
    });
    return size;
  }

  spawnOnStand = (inv: Inventory, standInfo: StandInfo, position: hz.Vec3, rotation: hz.Quaternion) => {
    const name = inv.name;

    const memeData = MM.getAllMemes()!.find(data => data.name === name);
    if (!memeData) {
      console.warn(`El asset con nombre "${name}" que buscas parece que no existir, revisa bien antes de hacer el canelo.`);
      return;
    }

    position.y += Number(memeData.offset_y);

    this.world.spawnAsset(memeData.grabbable_asset, position, rotation).then((entities) => {
      const component = entities[0].getComponents<MemeState>().find(value => value instanceof MemeState)!;

      // guardamos el estado:
      component.id = inv.id;
      component.name = memeData.name;
      component.player = this.playerAssociated;
      component.money_per_second = memeData.money_per_second;
      component.obtained = true;
      component.money_generated = inv.money_generated;
      component.price = inv.price;

      console.log(`Spawn intencionado: ${component.name}.`);

      standInfo.meme = entities[0];

      this.sendNetworkEvent(standInfo.stand, saveMemeInfoClient, { info: {id: component.id!, name: component.name!, price: component.price}});
      this.sendLocalBroadcastEvent(MemeIsPlacedEvent, { standInfo: standInfo });

      this.sendLocalEvent(standInfo.meme, memeTextEvent, { meme_id: standInfo.meme!.id, data: component });

      if(this.purchase) {
        if(this.purchase.quantity < 0) this.purchase.quantity = 0; else this.purchase.quantity--;
      }
    });
  }

  start() {
    this.connectLocalEvent(this.props.base!, destroyMemeEvent, (data) => {
      if (data.base_name !== this.props.base!.name.get()) return;

      // we delete the meme (oh really?? I wouldn't have guessed)
      const standInfo = this.stands!.find(value => value.meme?.getComponents<MemeState>().find(value => value instanceof MemeState)!.id === data.purchase_id);
      if(!standInfo) return;
      this.world.deleteAsset(standInfo.meme!, true).then(() => {
        standInfo.meme = undefined;
      });
    });
    this.connectLocalEvent(
      this.props.base!,
      playerRegisteredEvent,
      (data) => {
        if (data.base_name !== this.props.base!.name.get()) return;
        this.playerAssociated = data.player;
      }
    );
    this.connectLocalEvent(
      this.props.base!,
      inventoryUpdateEvent,
      (data) => {
        const playerData = PBS.playerMap.get(data.player)!;
        if (playerData.base_name !== this.props.base!.name.get()) return;

        this.playerAssociated = data.player;

        const inv = data.inventory;
        inv.forEach(obj => {

          const standInfo = this.stands?.find(value => !value.meme);
          if(!standInfo) return; // if this the case, something strange is happening

          this.spawnOnStand(obj, standInfo, standInfo.stand.position.get(), standInfo.stand.rotation.get());
        });
      }
    );
    this.connectLocalEvent(
      this.props.base!,
      playerUnregisteredEvent,
      (data) => {
        if (data.base_name !== this.props.base!.name.get()) return;
        // we delete... again
        this.stands!.forEach(stand => {
          const component = stand.meme?.getComponents<MemeState>().find(value => value instanceof MemeState)!;
          if(!component) return;
          if(component.stolen) {
            component.owner_left = true;
            stand.meme = undefined;
            return;
          }
          this.world.deleteAsset(stand.meme!, true).then(() => {
            stand.meme = undefined;
          });
        });
      }
    );
    this.connectLocalEvent(
      this.props.base!,
      saveMemeEvent,
      (data) => {
        if (data.base_name !== this.props.base!.name.get()) return;

        const standInfo = this.stands?.find(info => !info.meme);
        if(!standInfo) return; // if this the case, something strange is happening

        this.purchase = data.purchase;

        // swapping between animated entity and grabbable entity 
        const component = data.meme.getComponents<MemeState>().find(value => value instanceof MemeState)!;

        const memeInfo: Inventory = {id: component.id!, name: component.name!, money_generated: component.money_generated, price: component.price};

        if(component.stolen && component.player) {
          const findingPlayer = PBS.playerMap.get(component.player);
          if(findingPlayer) {
            const stands = this.world.findEntity(PBS.playerMap.get(component.player)!.base_name)!.children.get().find(value => value.tags.contains('stands'))!;
            const comp = stands.getComponents<StandUpdater>()[0];
            const standInf = comp.stands!.find(value => value.meme?.getComponents<MemeState>().find(value => value instanceof MemeState)!.id === component.id);
            standInf!.meme = undefined;
          }
        }

        this.spawnOnStand(memeInfo, standInfo, standInfo.stand.position.get(), standInfo.stand.rotation.get());
        this.world.deleteAsset(data.meme, true);
      }
    );
  }
}
hz.Component.register(StandUpdater);