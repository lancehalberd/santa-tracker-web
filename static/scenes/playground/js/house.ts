/*
 * Copyright 2015 Google Inc. All rights reserved.
 *
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not
 * use this file except in compliance with the License. You may obtain a copy of
 * the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
 * WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
 * License for the specific language governing permissions and limitations under
 * the License.
 */

goog.provide('app.House');

goog.require('app.Constants');
goog.require('app.InputEvent');
goog.require('app.shared.utils');

/**
 * House class. Encapsulates the behavior of a single house in the playground.
 *
 * @constructor
 */
app.House = function(this: any, context: Element | JQuery) {
  this.context_ = context;
  this.$context_ = $(context);

  this.eyesMediator = null;
  this.colorMediator = null;

  this.$noses_ = this.$context_.find(app.Constants.HOUSE_NOSE_SELECTOR);
  this.$iris_ = this.$context_.find(app.Constants.HOUSE_IRIS_SELECTOR);
  this.$background_ = this.$context_.find(app.Constants.HOUSE_BG_SELECTOR);
  this.$window_ = $(window);

  this.mouthContainer = this.$context_.find('.face__mouth')[0];
  this.mouthEllipse = this.$context_.find('.face__mouth svg ellipse')[0];

  this.colorPlayer = null;
  this.eyesPlayer = null;
  this.mouthPlayer = null;

  // maintain scope
  this.onHouseClick_ = this.onHouseClick_.bind(this);
  this.onNoseClick_ = this.onNoseClick_.bind(this);
  this.onWindowResize_ = this.onWindowResize_.bind(this);

  this.color = this.$context_.data('color');
  this.noseIndex_ = 0;
  this.isBusyBeingSurprised = false;
  this.numberOfNoses_ = this.$noses_.length;
  this.prevTheta = 0;

  this.eyesPosition_ = {x: 0, y: 0};

  // Go!
  this.init_();
};

app.House.prototype = {

  /**
   * Initializes the house by binding some events.
   */
  init_: function(this: any) {
    this.addEventListeners_();

    // mouth
    this.mouthNormal = {
      cx: parseFloat(this.mouthEllipse.getAttribute('cx') || '0'),
      cy: parseFloat(this.mouthEllipse.getAttribute('cy') || '0'),
      rx: parseFloat(this.mouthEllipse.getAttribute('rx') || '0'),
      ry: parseFloat(this.mouthEllipse.getAttribute('ry') || '0')
    };

    this.mouthSurprised = app.Constants.MOUTH_SURPRISED;

    this.calculatePositions_();
  },

  calculatePositions_: function(this: any) {
    const irisWidth = this.$iris_.width() || 0;
    this.iris_ = {
      x: 0,
      y: 0,
      size: irisWidth,
      radius: irisWidth / 2
    };

    const houseRect = this.$context_[0].getBoundingClientRect();
    const irisRect = this.$iris_[0].getBoundingClientRect();
    this.eyesPosition_ = {
      x: (houseRect.left + houseRect.right) / 2,
      y: irisRect.top + this.iris_.radius
    };

    // How much far the iris can go, don't exceed the eye
    this.distanceThreshold_ = app.Constants.EYE_DIAMETER - this.iris_.radius - 1;

    // How far away from the eyes the iris have moved furthest from the eye center
    this.maxEyeMoveThreashold_ = this.$context_.width();
  },

  onWindowResize_: function(this: any) {
    this.calculatePositions_();
  },

  addEventListeners_: function(this: any) {
    this.$context_.on(app.InputEvent.START, this.onHouseClick_);
    this.$noses_.on(app.InputEvent.START, this.onNoseClick_);
    this.$window_.on('resize', this.onWindowResize_);
  },

  removeEventListeners_: function(this: any) {
    this.$context_.off(app.InputEvent.START, this.onHouseClick_);
    this.$noses_.off(app.InputEvent.START, this.onNoseClick_);
    this.$window_.off('resize', this.onWindowResize_);
  },

  onHouseClick_: function(this: any) {
    if (this.colorMediator) {
      this.colorMediator.publish(this.color, this);
    }
    if (window.santaApp && window.santaApp.fire) {
      window.santaApp.fire('sound-trigger', 'playground_color');
    }
  },

  onNoseClick_: function(this: any, e: JQuery.TriggeredEvent) {
    e.stopPropagation();
    e.stopImmediatePropagation();

    const oldNoseIndex = this.noseIndex_ % this.numberOfNoses_;
    const oldNose = this.$noses_[oldNoseIndex];

    // start new animation
    this.noseIndex_++;
    const newNoseIndex = this.noseIndex_ % this.numberOfNoses_;
    const newNose = this.$noses_[newNoseIndex];

    const animationTiming: KeyframeEffectOptions = {
      duration: app.Constants.NOSE_TRANSITION_DURATION,
      fill: 'both' as FillMode,
      easing: app.Constants.EASE_OUT_QUAD
    };

    const anim = new GroupEffect([
      new KeyframeEffect(newNose, [
        {transform: 'scale(0) rotate(-90deg)', visibility: 'hidden'},
        {transform: 'scale(1) rotate(0deg)', visibility: 'visible'}
      ], animationTiming),
      new KeyframeEffect(oldNose, [
        {transform: 'scale(1) rotate(0deg)', visibility: 'visible'},
        {transform: 'scale(0) rotate(90deg)', visibility: 'hidden'}
      ], animationTiming)
    ]);

    (document as any).timeline.play(anim);

    this.makeSurpriseFace_(
      app.Constants.SURPRISED_FACE_NOSE_DURATION,
      app.Constants.SURPRISED_FACE_NOSE_DELAY
    );

    if (window.santaApp && window.santaApp.fire) {
      window.santaApp.fire('sound-trigger', 'playground_nose');
    }
  },

  animateSmallMouth_: function(this: any, timeFraction: number, effect: any) {
    const rx = this.mouthNormal.rx + (this.mouthSurprised.rx - this.mouthNormal.rx) * timeFraction;
    const ry = this.mouthNormal.ry + (this.mouthSurprised.ry - this.mouthNormal.ry) * timeFraction;
    const cx = this.mouthNormal.cx + (this.mouthSurprised.cx - this.mouthNormal.cx) * timeFraction;
    const cy = this.mouthNormal.cy + (this.mouthSurprised.cy - this.mouthNormal.cy) * timeFraction;
    effect.target.setAttribute('rx', rx);
    effect.target.setAttribute('ry', ry);
    effect.target.setAttribute('cx', cx);
    effect.target.setAttribute('cy', cy);
  },

  animateLargeMouth_: function(this: any, timeFraction: number, effect: any) {
    const rx = this.mouthSurprised.rx + (this.mouthNormal.rx - this.mouthSurprised.rx) * timeFraction;
    const ry = this.mouthSurprised.ry + (this.mouthNormal.ry - this.mouthSurprised.ry) * timeFraction;
    const cx = this.mouthSurprised.cx + (this.mouthNormal.cx - this.mouthSurprised.cx) * timeFraction;
    const cy = this.mouthSurprised.cy + (this.mouthNormal.cy - this.mouthSurprised.cy) * timeFraction;
    effect.target.setAttribute('rx', rx);
    effect.target.setAttribute('ry', ry);
    effect.target.setAttribute('cx', cx);
    effect.target.setAttribute('cy', cy);
  },

  makeSuprisedMouth_: function(this: any, surprisedDuration: number, surprisedDelay: number) {
    if (!app.shared.utils.playerFinished(this.mouthPlayer)) {
      // keep surprised face while clicking fast on nose
      this.mouthPlayer.currentTime = surprisedDelay + app.Constants.SUPRISED_ANIMATION_DURATION;
      return;
    }

    const smallMouthEffect = new KeyframeEffect(this.mouthEllipse, [], {
      delay: surprisedDelay,
      duration: app.Constants.SUPRISED_ANIMATION_DURATION,
      easing: app.Constants.EASE_OUT_QUAD,
      fill: 'forwards' as FillMode
    });
    (smallMouthEffect as any).onsample = this.animateSmallMouth_.bind(this);

    const largeMouthEffect = new KeyframeEffect(this.mouthEllipse, [], {
      delay: surprisedDuration,
      duration: app.Constants.SUPRISED_ANIMATION_DURATION,
      easing: app.Constants.EASE_OUT_QUAD,
      fill: 'forwards' as FillMode
    });
    (largeMouthEffect as any).onsample = this.animateLargeMouth_.bind(this);

    this.mouthAnimation = new SequenceEffect([smallMouthEffect, largeMouthEffect]);
    this.mouthPlayer = (document as any).timeline.play(this.mouthAnimation);
  },

  makeSuprisedEyes_: function(this: any, surprisedDuration: number, surprisedDelay: number) {
    if (!app.shared.utils.playerFinished(this.eyesPlayer)) {
      // keep surprised face while clicking fast on nose
      this.eyesPlayer.currentTime = surprisedDelay + app.Constants.SUPRISED_ANIMATION_DURATION;
      return;
    }

    this.isBusyBeingSurprised = true;

    const animObj = {
      aIn: {
        from: { transform: 'scale(1)' },
        to: { transform: 'scale(0.6)' }
      },
      aOut: {
        from: { transform: 'scale(0.6)' },
        to: { transform: 'scale(1)' }
      },
      timingIn: {
        duration: app.Constants.SUPRISED_ANIMATION_DURATION,
        delay: surprisedDelay,
        fill: 'forwards' as FillMode,
        easing: app.Constants.EASE_OUT_QUAD
      },
      timingOut: {
        duration: app.Constants.SUPRISED_ANIMATION_DURATION,
        delay: surprisedDuration,
        fill: 'forwards' as FillMode,
        easing: app.Constants.EASE_OUT_QUAD
      }
    };

    const anim = new GroupEffect([
      new SequenceEffect([
        new KeyframeEffect(this.$iris_.eq(0)[0],
          [animObj.aIn.from, animObj.aIn.to],
          animObj.timingIn
        ),
        new KeyframeEffect(this.$iris_.eq(0)[0],
          [animObj.aOut.from, animObj.aOut.to],
          animObj.timingOut
        )
      ]),
      new SequenceEffect([
        new KeyframeEffect(this.$iris_.eq(1)[0],
          [animObj.aIn.from, animObj.aIn.to],
          animObj.timingIn
        ),
        new KeyframeEffect(this.$iris_.eq(1)[0],
          [animObj.aOut.from, animObj.aOut.to],
          animObj.timingOut
        )
      ])
    ], {fill: 'none' as FillMode});

    this.eyesPlayer = (document as any).timeline.play(anim);

    app.shared.utils.onWebAnimationFinished(this.eyesPlayer, () => {
      // Unlock the surprised flag so the eyes can follow the mouse
      this.isBusyBeingSurprised = false;
    });
  },

  makeSurpriseFace_: function(this: any, surprisedDuration: number, surprisedDelay: number) {
    this.makeSuprisedMouth_(surprisedDuration, surprisedDelay);
    this.makeSuprisedEyes_(surprisedDuration, surprisedDelay);
  },

  changeColor: function(this: any, hexColor: string) {
    const el = this.$background_[0];
    const style = window.getComputedStyle(el);

    const anim = new SequenceEffect([
        new KeyframeEffect(el,
          [
            { fill: style.fill },  // transform from current color
            { fill: hexColor }
          ],
          {
            duration: app.Constants.COLOR_IN_DURATION,
            fill: 'forwards' as FillMode,
            easing: app.Constants.EASE_IN_QUAD
          }),
        new KeyframeEffect(el,
          [
            { fill: hexColor },
            { fill: this.color }
          ],
          {
            duration: app.Constants.COLOR_OUT_DURATION,
            delay: app.Constants.COLOR_OUT_DELAY,
            fill: 'forwards' as FillMode,
            easing: app.Constants.EASE_OUT_QUAD
          })
    ], {fill: 'none' as FillMode});

    this.colorPlayer = (document as any).timeline.play(anim);

    this.makeSurpriseFace_(
      app.Constants.SURPRISED_FACE_COLOR_DURATION,
      app.Constants.SURPRISED_FACE_COLOR_DELAY
    );
  },

  moveEyes: function(this: any, mouse: { x: number; y: number }) {
    if (this.isBusyBeingSurprised) {
      return;
    }

    const adj = mouse.x - this.eyesPosition_.x;
    const opp = mouse.y - this.eyesPosition_.y;

    const theta = -1 * Math.atan2(adj, opp) * (180 / Math.PI);
    const maxDistance = Math.max(Math.abs(adj), Math.abs(opp));
    const distanceMultiplier = Math.min(1, maxDistance / this.maxEyeMoveThreashold_);
    const px = this.distanceThreshold_ * distanceMultiplier;

    this.$iris_.css(
        'transform', 'rotate(' + theta + 'deg) translateY(' + px + 'px)');

    this.prevTheta = theta;
  },

  destroy: function(this: any) {
    this.removeEventListeners_();
  }
};
