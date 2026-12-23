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

goog.provide('app.HouseEyesMediator');

goog.require('app.Constants');

interface HouseEyesSubscribable {
  eyesMediator?: any;
  moveEyes?: (mouse: { x: number; y: number }) => void;
}

/**
 * House eyes mediator. Coordinates house eye movement relative to mouse position.
 *
 * @constructor
 */
app.HouseEyesMediator = function(this: any, context: Element | JQuery) {
  this.onMouseMove_ = this.onMouseMove_.bind(this);

  this.$context_ = $(context);
  this.houses = {} as Record<string, HouseEyesSubscribable>;

  this.$context_.on('mousemove', this.onMouseMove_);
};

/**
 * Destroys this mediator.
 */
app.HouseEyesMediator.prototype.destroy = function(this: any) {
  this.houses = {};
  this.$context_.off('mousemove', this.onMouseMove_);
};

/**
 * Subscribe to this mediator to be able to receive published messages.
 */
app.HouseEyesMediator.prototype.subscribe = function(this: any, key: string, house: HouseEyesSubscribable) {
  if (house) {
    this.houses[key] = house;
    house.eyesMediator = this;
  }
};

/**
 * Unsubscribe to this mediator to no longer receive published messages.
 */
app.HouseEyesMediator.prototype.unsubscribe = function(this: any, key: string) {
  if (Object.prototype.hasOwnProperty.call(this.houses, key)) {
    delete this.houses[key];
  }
};

/**
 * Callback for when the mouse is moving.
 */
app.HouseEyesMediator.prototype.onMouseMove_ = function(this: any, event: JQuery.TriggeredEvent) {
  const mouse = {
    x: event.pageX || 0,
    y: event.pageY || 0,
  };

  for (const key in this.houses) {
    if (typeof this.houses[key].moveEyes === 'function') {
      this.houses[key].moveEyes!(mouse);
    }
  }
};
