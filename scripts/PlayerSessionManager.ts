import * as hz from 'horizon/core';
import { MemeState } from 'MemeState';
import { Inventory, PBS } from 'PlayerBaseStore';
import { StandUpdater } from 'StandUpdater';

const playerMoneyChangedEvent = new hz.NetworkEvent<{base_name: string, player_money: number}>('playerMoneyChangedEvent');

const playerRegisteredEvent = new hz.LocalEvent<{ player: hz.Player, base_name: string }>('playerRegisteredEvent');
const playerUnregisteredEvent = new hz.LocalEvent<{ base_name: string }>('playerUnregisteredEvent');

const inventoryUpdateEvent = new hz.LocalEvent<{ inventory: Inventory[], player: hz.Player }>('inventoryUpdateEvent');

class PlayerSessionManager extends hz.Component<typeof PlayerSessionManager> {
  static propsDefinition = { all_bases: { type: hz.PropTypes.Entity }, spawn_point: { type: hz.PropTypes.Entity }, bat: {type: hz.PropTypes.Asset} };

  preStart(): void {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerEnterWorld,
      (player) => {
        this.pushPlayer(player);
      }
    );

    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerExitWorld,
      (player) => {
        this.popPlayer(player);
      }
    );
  }

  start() {}

  pushPlayer = (player: hz.Player) => {
    if (PBS.allowedBases.length <= 0 || PBS.playerMap.has(player)) return;
    const base_name = PBS.allowedBases.pop()!;
    PBS.playerMap.set(player, {base_name: base_name, money: 1000000});
    PBS.baseMap.set(base_name, player);

    const base = this.world.findEntity(base_name)!;

    // spawning bat (as a weapon)
    this.world.spawnAsset(this.props.bat!, player.position.get()).then((ent) => {
      ent[0].as(hz.GrabbableEntity).forceHold(player, hz.Handedness.Right, true);
    });

    // ownership (local scripts)
    const playerUI = base.children.get().find(value => value.tags.contains('player_ui'))!;
    playerUI.owner.set(player);

    const input = base.children.get().find(value => value.tags.contains('SimpleInputAPITest'))!;
    input.owner.set(player);

    const displayUI = base.children.get().find(value => value.tags.contains('display_ui'))!;
    displayUI.owner.set(player);

    const stands = base.children.get().find(value => value.tags.contains('stands'))!;
    stands.children.get().forEach((stand) => {
      const sellTrigger = stand.children.get().find(value => value.tags.contains('sell_trigger'))!;
      sellTrigger.owner.set(player);
    });
  
    // load persistent variabls
    const moneyPlayerVariable = this.world.persistentStorage.getPlayerVariable(player, 'Player:money');
    const InvPlayerVariable = this.world.persistentStorage.getPlayerVariable<Inventory[]>(player, 'Player:inventory');

    if(moneyPlayerVariable) PBS.playerMap.get(player)!.money = moneyPlayerVariable;
    if(InvPlayerVariable) {
      this.sendLocalEvent(base, inventoryUpdateEvent, { inventory: InvPlayerVariable, player: player });
    }

    this.sendLocalEvent(base, playerRegisteredEvent, { player: player, base_name: base_name });

    this.sendNetworkEvent(player, playerMoneyChangedEvent, { base_name: base_name, player_money: PBS.playerMap.get(player)!.money });

    console.log(`Jugador ${player.name.get()} ha claimeado la base cuyo nombre es: ${base_name}, dinero: ${PBS.playerMap.get(player)!.money}`);
  }

  popPlayer = (player: hz.Player) => {
    const base_name = PBS.playerMap.get(player)!.base_name!;

    // saving money and inventory, simple as that
    this.world.persistentStorage.setPlayerVariable(player, 'Player:money', PBS.playerMap.get(player)!.money);

    const base = this.world.findEntity(base_name)!;
    const stands = base.children.get().find(ent => ent.tags.contains('stands'))!;
    const component = stands.getComponents<StandUpdater>()[0];

    const inv: Inventory[] = [];
    component.stands!.forEach((stand) => {
      if(!stand.meme) return;
      const comp = stand.meme.getComponents<MemeState>().find(value => value instanceof MemeState)!;
      if(comp.stolen) return;
      
      inv.push({id: comp.id!, name: comp.name!, money_generated: comp.money_generated, price: comp.price});
    });

    this.world.persistentStorage.setPlayerVariable(player, 'Player:inventory', inv);

    PBS.playerMap.delete(player);
    PBS.baseMap.delete(base_name);
    PBS.allowedBases.push(base_name);

    this.sendLocalEvent(base, playerUnregisteredEvent, { base_name: base_name });
  }

  peek = <T>(arr: T[]): T | undefined => {
    return arr[arr.length - 1];
  }
}
hz.Component.register(PlayerSessionManager);