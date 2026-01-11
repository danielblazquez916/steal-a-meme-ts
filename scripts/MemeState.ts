import * as hz from 'horizon/core';

export class MemeState extends hz.Component<typeof MemeState> {
  static propsDefinition = {};

  id?: string; // ID is only assigned when a meme is saved
  name?: string;
  money_per_second: number = 0;
  obtained: boolean = false;
  player?: hz.Player;
  stolen: boolean = false;
  money_generated: number = 0;
  price: number = 0;
  owner_left: boolean = false;

  start() {}
}
hz.Component.register(MemeState);