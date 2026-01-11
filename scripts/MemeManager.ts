import * as hz from 'horizon/core';
import { MemeState } from 'MemeState';

interface MemeData {
  name: string, // it should be unique
  grabbable_asset: hz.Asset,
  animated_asset: hz.Asset,
  money_per_second: number,
  price: number,
  offset_y: string,
}

const memeSpawned = new hz.LocalEvent<{}>('MemeSpawned');

export class MemeManager extends hz.Component<typeof MemeManager> {
  static propsDefinition = { 
    name: {type: hz.PropTypes.StringArray},
    money_per_second: {type: hz.PropTypes.NumberArray},
    price: {type: hz.PropTypes.NumberArray},
    animated_asset: {type: hz.PropTypes.AssetArray},
    grabbable_asset: {type: hz.PropTypes.AssetArray},
    offset_y: {type: hz.PropTypes.StringArray}
  };

  private all_memes: MemeData[] = [];

  initialize = () => {
    for(let i = 0; i < this.props.name.length; i++) {
      MM.all_memes.push({
        name: this.props.name[i], 
        price: this.props.price[i], 
        money_per_second: this.props.money_per_second[i], 
        animated_asset: this.props.animated_asset[i], 
        grabbable_asset: this.props.grabbable_asset[i],
        offset_y: this.props.offset_y[i],
      });
    }
  }

  preStart(): void {
    this.initialize();
  }

  getAllMemes() {
    return MM.all_memes;
  }

  getMemeData = (name: string): MemeData|undefined => {
    return MM.all_memes!.find(data => data.name === name);
  }

  // THIS METHOD ONLY SPAWNS A MEME IN THE RUNWAY, DON'T USE IT TO SPAWN SOMETHING
  // IN A STAND!!!!
  private spawnRandom = (position?: hz.Vec3) => {
    const pos = position ? position : this.entity.position.get();
    const memeData = MM.all_memes![Math.floor(Math.random() * MM.all_memes!.length)];
    
    this.world.spawnAsset(memeData.animated_asset, pos).then(
      (entities) => {
        const component = entities[0].getComponents<MemeState>().find(value => value instanceof MemeState)!;

        component.name = memeData.name;
        component.money_per_second = memeData.money_per_second;
        component.price = memeData.price;
        
        console.log(`Spawn aleatorio: ${component.name}.`);
        this.sendLocalEvent(entities[0], memeSpawned, {});
      }
    );
  }

  start() {
    this.async.setInterval(
      () => {
        this.spawnRandom();
      }, 4000
    );
  }
}

export const MM: MemeManager = new MemeManager();

hz.Component.register(MemeManager);