/**
 * Ambient type declarations for Santa Tracker.
 */

declare namespace goog {
  function provide(name: string): void;
  function require(name: string): void;
}

declare namespace app {
  var Constants: any;
  var HouseColorMediator: any;
  var HouseEyesMediator: any;
  var House: any;
  var Scene: any;
  var Game: any;
  var InputEvent: any;
  namespace shared {
    namespace utils {
      function playerFinished(player: any): boolean;
      function onWebAnimationFinished(player: any, callback: () => void): void;
    }
  }
}

declare module '*:closure.js' {
  const Game: any;
  export default Game;
}

declare module '*:closure-*.js' {
  const Game: any;
  export default Game;
}

declare module '*/magic.js' {
  export function _msg(strings: TemplateStringsArray, ...keys: any[]): string;
  export function _static(path: string): string;
}

declare module '*.css' {
  const styles: CSSStyleSheet;
  export default styles;
}

declare module '*.scss' {
  const styles: CSSStyleSheet;
  export default styles;
}

interface Window {
  santaApp: any;
  ga?: (...args: any[]) => void;
}

declare var GroupEffect: any;
declare var KeyframeEffect: any;
declare var SequenceEffect: any;
