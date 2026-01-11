import * as hz from 'horizon/core';
import * as ui from 'horizon/ui';
import { formatNumberShort } from 'MoneyGeneratorUpdater';

const sellDialogActivatedEvent = new hz.LocalEvent<{info: {id: string, name: string, price: number}}>('sellDialogActivatedEvent');
const sellFinishedEvent = new hz.NetworkEvent<{meme: {id: string}}>('sellFinishedEvent');

class SellDisplay extends ui.UIComponent<typeof SellDisplay> {
  static propsDefinition = {base: { type: hz.PropTypes.Entity }};

  private meme_info = new ui.Binding<{name: string, price: number}>({name: 'nameless', price: 0});
  private meme_id?: string;

  disableUI(option: boolean) {
    this.entity.visible.set(!option);
  }

  initializeUI(): ui.UINode {
    if (this.world.getServerPlayer() === this.entity.owner.get()) return ui.View({});

    this.connectLocalEvent(this.entity.owner.get(), sellDialogActivatedEvent, (data) => {
      this.meme_id = data.info.id;
      this.meme_info.set((value) => {
        value.name = data.info.name;
        value.price = data.info.price;
        return value;
      });
      this.disableUI(false);
    });

    return ui.View({
      children: [
        ui.View({
          children: [
            ui.Text({
              text: this.meme_info.derive(value => `Do you want to sell ${value.name} to receive ${formatNumberShort(value.price/2)}?`),
              style: {
                color: hz.Color.white,
                fontSize: 24,
                textAlign: 'center',
                marginBottom: 16,
              },
            }),
            ui.View({
              children: [
                ui.Pressable({
                  children: ui.Text({
                    text: 'Yes',
                    style: {
                      color: hz.Color.white,
                      fontSize: 18,
                    },
                  }),
                  style: {
                    backgroundColor: hz.Color.green,
                    borderRadius: 8,
                    width: 80,
                    height: 36,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 8,
                  },
                  onClick: () => {
                    this.disableUI(true);
                    this.sendNetworkEvent(this.entity.owner.get(), sellFinishedEvent, {meme: {id: this.meme_id!}});
                  },
                }),
                ui.Pressable({
                  children: ui.Text({
                    text: 'No',
                    style: {
                      color: hz.Color.white,
                      fontSize: 18,
                    },
                  }),
                  style: {
                    backgroundColor: hz.Color.red,
                    borderRadius: 8,
                    width: 80,
                    height: 36,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: 8,
                  },
                  onClick: () => {
                    this.disableUI(true);
                  },
                }),
              ],
              style: {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              },
            }),
          ],
          style: {
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            backgroundColor: 'black',
            borderRadius: 10,
          },
        }),
      ],
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
      },
    });
  }
}

hz.Component.register(SellDisplay);