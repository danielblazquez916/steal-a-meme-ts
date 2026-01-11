import * as hz from 'horizon/core';
import { MemeState } from 'MemeState';
import { generateUniqueID, PBS } from 'PlayerBaseStore';

const playerRegisteredEvent = new hz.LocalEvent<{ player: hz.Player, base_name: string }>('playerRegisteredEvent');
const saveMemeEvent = new hz.LocalEvent<{ meme: hz.Entity, base_name: string, purchase: {quantity: number} }>('saveMemeEvent');

export class SaveMeme extends hz.Component<typeof SaveMeme> {
  static propsDefinition = {base: {type: hz.PropTypes.Entity}};

  private playerAssociated?: hz.Player;
  purchase: {quantity: number} = {quantity: 0};

  preStart(): void {
    this.connectLocalEvent(
      this.props.base!,
      playerRegisteredEvent,
      (data) => {
        if (data.base_name !== this.props.base!.name.get()) return;
        this.playerAssociated = data.player;
      }
    );
  }

  save = (meme: hz.Entity) => {
    const component = meme.getComponents<MemeState>().find(value => value instanceof MemeState)!;
    const ID = generateUniqueID();
    component.obtained = true;
    component.id = ID;
  }

  start() {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnEntityEnterTrigger,
      (entity) => {
        const comp = entity.getComponents<MemeState>().find(value => value instanceof MemeState)!;
        const success = this.playerAssociated ? (comp.stolen ? this.playerAssociated.id !== comp.player!.id : this.playerAssociated.id === comp.player!.id) : false;

        if(!success) return;
        this.save(entity);
        PBS.playerMap.get(this.playerAssociated!)!.meme_stole = undefined;
        this.sendLocalEvent(this.props.base!, saveMemeEvent, { meme: entity, base_name: this.props.base!.name.get(), purchase: this.purchase });       
      }
    );
  }
}
hz.Component.register(SaveMeme);