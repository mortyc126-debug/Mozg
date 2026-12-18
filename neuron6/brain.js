'use strict';
const { Brain } = require('../neuron5/src/brain');
const { stream } = require('../neuron5/src/rng');

// Одна попытка — один выбор. Непогашенные следы сохраняются между попытками.
class Episodes {
  constructor(random, remember = true, delayed = true) {
    this.random = random;
    this.delayed = delayed;
    this.remember = remember;
    this.target = -1;
    this.places = Array.from({length: 3}, () => ({tries: 0, pending: 0, paid: 0}));
  }
  choose() {
    const score = this.places.map(p => (p.paid + 1) / (p.tries + 2));
    const best = Math.max(...score);
    const explore = !this.remember || this.random() < 0.12;
    const pool = score.map((_, i) => i).filter(i => explore || score[i] === best);
    return pool[Math.floor(this.random() * pool.length)];
  }
  step(carry, strength, energy, died) {
    const near = strength.indexOf(Math.max(...strength));
    const here = this.places[near];
    if (!carry && this.target >= 0) {
      if (!died && near === this.target && strength[near] > 2) here.pending++;
      this.target = -1;
    }
    // Рост сытости гасит ровно один след. После смерти восстановление тела не награда.
    if (!died && strength[near] > 2 && here.pending && energy - this.energy > 0.3) {
      here.pending--;
      here.paid++;
    }
    if (!this.delayed) for (const p of this.places) p.pending = 0;
    this.energy = energy;
    if (carry && this.target < 0) {
      this.target = this.choose();
      this.places[this.target].tries++;
    }
    return this.target;
  }
}

class Brain6 extends Brain {
  constructor(cfg, world, seed, mode = 'memory') {
    super(cfg, world, seed);
    if (mode === 'off' || !cfg.SEAS) return;
    if (!['memory','random','immediate'].includes(mode) || !cfg.BG || cfg.SHAND || cfg.BCAR)
      throw Error('Для опыта нужны BG=1, SHAND=BCAR=0 и режим memory, immediate или random');
    const I = world.innate;
    const pairs = [[I.fl,I.fr],[I.wl,I.wr],[I.dl,I.dr]];
    const memory = this.episodes = new Episodes(stream(seed, 'эпизоды'), mode !== 'random', mode !== 'immediate');
    const port = this.course = this.bus.add('курс', null, 'эпизод', 0);
    this.organs.push({sense(B) {
      const v = B.bus.val, read = k => v[B.nerve[k]];
      const smells = pairs.map(([l,r]) => (read(l)+read(r))/2);
      const j = memory.step(read(I.cr) > 0.5, smells, read(I.e), v[B.comfort] < -cfg.KDPEN/2);
      v[port] = j < 0 ? 0 : cfg.GF * (read(pairs[j][0])-read(pairs[j][1]));
      B.led.work(null, 20);
    }});
  }
  drive(k, v) {
    if (this.course !== undefined && k === this.map.m)
      v = Math.max(-4, Math.min(4, v + this.map.sign * this.bus.val[this.course]));
    super.drive(k, v);
  }
}
module.exports = { Brain6, Episodes };
