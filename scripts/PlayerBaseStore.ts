import * as hz from 'horizon/core';

export type Inventory = {
  id: string,
  name: string,
  money_generated: number,
  price: number
}

type PlayerData = {
  base_name: string,
  money: number,
  meme_stole?: hz.Entity,
}

export function generateUniqueID() {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

export class PlayerBaseStore extends hz.Component<typeof PlayerBaseStore> {

  static propsDefinition = { all_bases: { type: hz.PropTypes.Entity } };

  public playerMap: Map<hz.Player, PlayerData> = new Map();
  public baseMap: Map<string, hz.Player> = new Map();
  public allowedBases: string[] = [];

  init = () => {
    const bases = this.props.all_bases!.children.get();
    bases.forEach((base) => {
      PBS.allowedBases.push(base.name.get());
    });
  }

  start() {this.init();}
}

// be careful when using a classic singleton in a game engine like this, because
// when a script is linked to an entity, it automatically instantiates it, so,
// if we want to control the lifecycle of a script, we should use the
// constant instead of "this"
export const PBS = new PlayerBaseStore();

hz.Component.register(PlayerBaseStore);