import { lazy, Suspense } from 'react';
import { LoadFailed, Notice } from '../components/ScreenNotice';

/** Runs `load` again once if it fails, then gives up with a component that offers a reload. */
export const loadOrOfferReload = (load, wait = 1500) => load()
  .catch(() => new Promise((resolve) => setTimeout(resolve, wait)).then(load))
  .catch(() => ({ default: LoadFailed }));

const screens = [];

/** A screen kept out of the main script and downloaded when first shown, or by preloadScreens. */
export function lazyScreen(load) {
  let file;
  const once = () => (file ??= loadOrOfferReload(load));
  screens.push(once);
  const Screen = lazy(once);
  return function LazyScreen(props) {
    return (
      <Suspense fallback={props.isOpen === false ? null : <Notice><p>Loading…</p></Notice>}>
        <Screen {...props} />
      </Suspense>
    );
  };
}

/** Fetches every screen once the first one is up, so later ones open at once and survive a new release. */
export const preloadScreens = () => screens.forEach((load) => load());
