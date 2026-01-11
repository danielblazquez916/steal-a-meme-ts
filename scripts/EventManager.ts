import * as hz from 'horizon/core';

type EventDefinition<T extends (object & hz.SerializableState)> = {
  name: string;
  create?: () => hz.LocalEvent<T> | hz.NetworkEvent<T>;
};

type Data = object & hz.SerializableState;

// whyyyyy is this game engine so baaaaad, like bro look at this piece of art which I can't use
export class EventManager extends hz.Component<typeof EventManager> {
  static propsDefinition = {};

  private cache = new Map<string, unknown>();

  get<T extends Data>(def: EventDefinition<T>) {
    const search = this.cache.get(def.name);
    if (!search) {
      if (!def.create) return;
      this.cache.set(def.name, def.create());
      return this.cache.get(def.name) as hz.LocalEvent<T> | hz.NetworkEvent<T>;
    }
    return search as hz.LocalEvent<T> | hz.NetworkEvent<T>;
  }

  start() { }
}

hz.Component.register(EventManager);