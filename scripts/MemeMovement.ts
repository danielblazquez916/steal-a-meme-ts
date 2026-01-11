import * as hz from 'horizon/core';
import {INavMesh, NavMeshAgent} from 'horizon/navmesh';

const PurchaseEvent = new hz.LocalEvent<{destination: hz.Vec3, meme_id: bigint}>('PurchaseEvent');

export class MemeMovement extends hz.Component<typeof MemeMovement> {
  static propsDefinition = {waypoint: {type: hz.PropTypes.Entity}};
  agent!: NavMeshAgent;
  navmesh!: INavMesh;

  purchase = () => {
    this.connectLocalEvent(
      this.entity,
      PurchaseEvent,
      (data) => {
        if(data.meme_id !== this.entity.id) return;
        this.moveTo(data.destination);
      }
    );
  }

  moveTo = (dest: hz.Vec3) => {
    const key_pos = new hz.Vec3(dest.x, this.entity.position.get().y, dest.z);
    const point = this.navmesh.getNearestPoint(key_pos, 3);
    if(point) this.agent.destination.set(point);
    else console.warn(`el meme ${this.entity.name.get()} no ha encontrado esa posición como viable.`);
  }
  
  ignorePlayer = (ignore: boolean) => {
    const def_mask = this.agent.avoidanceMask.get();
    const final_mask = ignore ? (def_mask & ~NavMeshAgent.Constants.LAYER_PLAYERS) : (def_mask & NavMeshAgent.Constants.LAYER_PLAYERS)
    this.agent.avoidanceMask.set(final_mask);
  }

  preStart(): void {
    this.purchase();
  }

  start = async () => {
    this.agent = this.entity.as(NavMeshAgent)!;
    const mesh = await this.agent.getNavMesh();
    this.navmesh = mesh!;

    this.ignorePlayer(true);
    if(!this.props.waypoint) return;
    this.moveTo(this.props.waypoint!.position.get());
  }
}
hz.Component.register(MemeMovement);