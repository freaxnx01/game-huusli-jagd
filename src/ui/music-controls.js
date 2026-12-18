import { t } from '../i18n.js';
import { el } from './dom.js';
import { getMusic } from './music.js';

// On/off button plus a 0-100 % slider for the background music. The screens are rebuilt on
// every language change, so a control that has left the page unsubscribes itself.
export function musicControls() {
  const music = getMusic();
  const wrap = el('span', 'music-controls');

  const button = el('button', 'btn small music-toggle');
  button.type = 'button';
  button.addEventListener('click', () => music.toggle());

  const slider = el('input', 'music-volume');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.step = '5';
  slider.setAttribute('aria-label', t('music.volume'));
  slider.addEventListener('input', () => music.setVolume(slider.value));

  const label = () => {
    button.textContent = t(music.enabled() ? 'music.off' : 'music.on');
    button.setAttribute('aria-pressed', String(!music.enabled()));
    slider.value = String(music.volume());
    slider.disabled = !music.enabled();
  };
  const unsubscribe = music.onChange(() => (wrap.isConnected ? label() : unsubscribe()));
  label();

  wrap.append(button, slider);
  return wrap;
}
