// import {eventRegistry} from 'EventManager';
import * as hz from 'horizon/core';
import { PBS } from 'PlayerBaseStore';

const barrierEvent = new hz.LocalEvent<{base_name: string, locked: boolean}>('barrierEvent');

class BarrierUpdater extends hz.Component<typeof BarrierUpdater> {
  static propsDefinition = {
    base: {type: hz.PropTypes.Entity}, 
    barrier: {type: hz.PropTypes.Entity}, 
    pos_outside: {type: hz.PropTypes.Entity}, 
    pos_inside: {type: hz.PropTypes.Entity}
  };

  private locked: boolean = false;
  private inside: boolean = false;

  connectBarrierEvent = () => {
    this.connectLocalEvent(
      this.props.base!,
      barrierEvent,
      (data) => {
        if(data.base_name !== this.props.base!.name.get()) return;
        this.locked = data.locked;

        this.changeStateBarrier(this.locked);
      }
    );
  }

  changeStateBarrier = (state: boolean) => {
    this.props.barrier!.visible.set(state);
    this.props.barrier!.collidable.set(state);
  }

  preStart(): void {
    this.connectBarrierEvent();
  }

  start() {
    this.connectCodeBlockEvent(
      this.entity,
      hz.CodeBlockEvents.OnPlayerEnterTrigger,
      (player) => {
        if(!this.locked) {
          if(!this.inside) this.inside = true;
          return;
        }
        const base_asoc = PBS.playerMap.get(player)!.base_name;
        if(base_asoc !== this.props.base!.name.get()) return;
        
        const obj_pos = this.inside ? this.props.pos_outside : this.props.pos_inside;
        const pos_ = new hz.Vec3(player.position.get().x, player.position.get().y, obj_pos!.position.get().z);
        player.position.set(pos_);

        this.inside = !this.inside;
      }
    );
  }
}
hz.Component.register(BarrierUpdater);