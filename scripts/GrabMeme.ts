import * as hz from 'horizon/core';
import { MemeState } from 'MemeState';
import { PBS } from 'PlayerBaseStore';
import { Warning } from 'PlayerUI';
import { SaveMeme } from 'SaveMeme';
import { StandInfo } from 'StandUpdater';

const MemeIsPlacedEvent = new hz.LocalEvent<{ standInfo?: StandInfo }>('MemeIsPlacedEvent');
const warning = new hz.NetworkEvent<{type: Warning}>('warning');

class GrabMeme extends hz.Component<typeof GrabMeme> {
  static propsDefinition = {};

  private origin?: {pos: hz.Vec3, rot: hz.Quaternion};
  private standInfo?: StandInfo;
  private stolenText?: hz.TextGizmo;

  setVisible(what: boolean , stand: hz.Entity) {
    if(!this.stolenText) this.stolenText = stand.children.get().find(ent => ent.tags.contains('stolen_text'))!.children.get()[0].as(hz.TextGizmo)!;
    this.stolenText.visible.set(what);
  }

  start() {
    this.connectLocalBroadcastEvent(MemeIsPlacedEvent, (data) => {
      if (!data.standInfo?.meme || this.entity.id !== data.standInfo.meme.id) return;
      this.origin = {pos: data.standInfo.meme.position.get(), rot: data.standInfo.stand.rotation.get()};
      this.standInfo = data.standInfo;
    });
    this.connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnGrabStart, (isRightHand,player) => {
      const comp = this.entity.getComponents<MemeState>().find(value => value instanceof MemeState)!;
      comp.stolen = true;
      if(comp.player!.id === player.id) return;

      this.sendNetworkEvent(comp.player!, warning, { type: Warning.SOMEONE_STEALING });

      const rec_zone = this.world.findEntity(PBS.playerMap.get(player)!.base_name)!.children.get().find(entity => entity.tags.contains('rec_zone'))!;
      rec_zone.getComponents<SaveMeme>()[0].purchase.quantity++;

      PBS.playerMap.get(player)!.meme_stole = this.entity;

      const stand = this.standInfo!.stand;
      this.setVisible(true, stand);
    });
    this.connectCodeBlockEvent(this.entity, hz.CodeBlockEvents.OnGrabEnd, (player) => {
      if(!this.origin) return;
      const comp = this.entity.getComponents<MemeState>().find(value => value instanceof MemeState)!;

      const stand = this.standInfo!.stand;
      comp.stolen = false;

      this.entity.position.set(this.origin.pos);
      this.entity.rotation.set(this.origin.rot);

      if(comp.player!.id === player.id) return;

      const rec_zone = this.world.findEntity(PBS.playerMap.get(player)!.base_name)!.children.get().find(entity => entity.tags.contains('rec_zone'))!;
      rec_zone.getComponents<SaveMeme>()[0].purchase.quantity--;

      this.setVisible(false, stand);

      PBS.playerMap.get(player)!.meme_stole = undefined;

      if(comp.owner_left) {
        this.world.deleteAsset(this.entity, true);
        return;
      }
    });
  }
}
hz.Component.register(GrabMeme);