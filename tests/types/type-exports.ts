import type * as Observers from "@type/observers";
import type * as Forms from "@type/forms";
import type { Core as SourceCore } from "@modules/core";
import type * as Root from "@type";
import type * as LegacyInterfaces from "@type/interfaces";
import type * as LegacyTypes from "@type/types";
import type * as Public from "../../dist/main";
import type * as Core from "@type/core";
import type * as Dom from "@type/dom";
import type * as Animations from "@type/animations";
import type * as Geometry from "@type/geometry";
import type * as Events from "@type/events";
import type * as Storage from "@type/storage";
import type * as Utilities from "@type/utilities";
import type * as Shared from "@type/shared";

import type * as Chrono from "@type/chrono";

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends
  (<T>() => T extends B ? 1 : 2) ? true : false;
type Compatible<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type Assert<T extends true> = T;

export type CategoryExports = [
  Assert<Equal<Root.SelectorInput, Core.SelectorInput>>,
  Assert<Equal<Root.CreationAttributes, Core.CreationAttributes>>,
  Assert<Equal<Root.DOMMethods, Dom.DOMMethods>>,
  Assert<Equal<Root.GlowColors, Animations.GlowColors>>,
  Assert<Equal<Root.GeometryMethods, Geometry.GeometryMethods>>,
  Assert<Equal<Root.HandlerEntry, Events.HandlerEntry>>,
  Assert<Equal<Root.WebStorageEntry, Storage.WebStorageEntry>>,
  Assert<Equal<Root.WebStorage, Storage.WebStorage>>,
  Assert<Equal<Root.ParsedType, Storage.ParsedType>>,
  Assert<Equal<Root.QueryParams, Utilities.QueryParams>>,
  Assert<Equal<Root.URLMeta, Utilities.URLMeta>>,
  Assert<Equal<Root.ParsedURL, Utilities.ParsedURL>>,
  Assert<Equal<Root.ParseURLError, Utilities.ParseURLError>>,
  Assert<Equal<Root.PlainObject, Shared.PlainObject>>,
];

export type CompatibilityExports = [
  Assert<Equal<Root.SelectorInput, Public.SelectorInput>>,
  Assert<Equal<Root.CreationAttributes, Public.CreationAttributes>>,
  Assert<Equal<Root.DOMMethods, LegacyInterfaces.DOMMethods>>,
  Assert<Equal<Root.GlowColors, LegacyInterfaces.GlowColors>>,
  Assert<Equal<Root.GeometryMethods, LegacyInterfaces.GeometryMethods>>,
  Assert<Equal<Root.HandlerEntry, LegacyTypes.HandlerEntry>>,
  Assert<Equal<Root.WebStorageEntry, LegacyInterfaces.WebStorageEntry>>,
  Assert<Equal<Root.WebStorage, LegacyInterfaces.WebStorage>>,
  Assert<Equal<Root.ParsedType, LegacyInterfaces.ParsedType>>,
  Assert<Equal<Root.QueryParams, LegacyTypes.QueryParams>>,
  Assert<Equal<Root.URLMeta, LegacyInterfaces.URLMeta>>,
  Assert<Equal<Root.ParsedURL, LegacyInterfaces.ParsedURL>>,
  Assert<Equal<Root.ParseURLError, LegacyInterfaces.ParseURLError>>,
  Assert<Equal<Root.PlainObject, LegacyTypes.PlainObject>>,
];

export type ExtractedCategoryExports = [
  Assert<Equal<Root.StorageManager, Storage.StorageManager>>,
  Assert<Equal<Root.DataAttributes, Core.DataAttributes>>,
  Assert<Equal<Root.DataUpdates, Core.DataUpdates>>,
  Assert<Equal<Root.CSSProperties, Dom.CSSProperties>>,
  Assert<Equal<Root.DOMChild, Dom.DOMChild>>,
  Assert<Equal<Root.DirectionalFadeType, Animations.DirectionalFadeType>>,
  Assert<Equal<Root.ElementCoordinates, Geometry.ElementCoordinates>>,
  Assert<Equal<Root.EventMethods, Events.EventMethods>>,
  Assert<Equal<Root.StorageKey, Storage.StorageKey>>,
  Assert<Equal<Root.DateInput, Chrono.DateInput>>,
  Assert<Equal<Root.TimeUnit, Chrono.TimeUnit>>,
  Assert<Equal<Root.ExpiryOptions, Chrono.ExpiryOptions>>,
  Assert<Equal<Root.ExpiryDiff, Chrono.ExpiryDiff>>,
  Assert<Equal<Root.DebouncedFunction, Utilities.DebouncedFunction>>,
  Assert<Equal<Root.TaskMeasurement, Utilities.TaskMeasurement>>,
  Assert<Equal<Root.DeviceType, Utilities.DeviceType>>,
  Assert<Equal<Root.GeoCoordinates, Utilities.GeoCoordinates>>,
];

export type ExtractedContractShapes = [
  Assert<Equal<Root.DirectionalFadeType, "fade" | "slide">>,
  Assert<Equal<Root.CSSProperties, Record<string, string>>>,
  Assert<Equal<Root.DOMChild, string | HTMLElement | SourceCore>>,
  Assert<Equal<Root.DataAttributes, Record<string, string | undefined>>>,
  Assert<Equal<Root.DataUpdates, Record<string, string | null>>>,
  Assert<Equal<Root.ElementCoordinates, { top: number; left: number }>>,
  Assert<Equal<Root.StorageKey, Pick<Root.WebStorageEntry, "name" | "namespace">>>,
  Assert<Equal<Root.DateInput, number | Date>>,
  Assert<Equal<Root.TimeUnit, "ms" | "seconds" | "minutes" | "hours" | "days">>,
  Assert<Equal<Root.ExpiryOptions, { minutes?: number; hours?: number; days?: number; weeks?: number }>>,
  Assert<Equal<Root.ExpiryDiff, {
    diff: number; isExpired: boolean; days: number; hours: number; minutes: number; seconds: number;
  }>>,
  Assert<Equal<Root.DebouncedFunction, ((...args: unknown[]) => void) & { cancel: () => void }>>,
  Assert<Equal<Root.DeviceType, "mobile" | "tablet" | "desktop">>,
  Assert<Equal<Root.GeoCoordinates, { lat: number; lon: number }>>,
  Assert<Equal<Root.TaskMeasurement, { time: number; result: unknown }>>,
];

export type GeneratedContractUsage = [
  Assert<Equal<typeof Public.Storage, Root.StorageManager>>,
  Assert<Equal<ReturnType<Public.Core["offset"]>, Root.ElementCoordinates>>,
  Assert<Compatible<Parameters<Public.Core["append"]>[0], Root.DOMChild>>,
  Assert<Equal<Parameters<Public.Core["pulseGlow"]>[2], Root.GlowColors | undefined>>,
  Assert<Equal<Parameters<Public.Core["directionalFade"]>[1], Root.DirectionalFadeType>>,
  Assert<Equal<Parameters<typeof Public.Chrono.setExpiryFromNow>[0], Root.ExpiryOptions | undefined>>,
  Assert<Equal<ReturnType<typeof Public.Chrono.getExpiryDiff>, Root.ExpiryDiff>>,
  Assert<Equal<ReturnType<typeof Public.Utilities.debounce>, Root.DebouncedFunction>>,
  Assert<Equal<ReturnType<typeof Public.Utilities.getDeviceType>, Root.DeviceType>>,
  Assert<Equal<ReturnType<typeof Public.Utilities.getCurrentCoordinates>, Promise<Root.GeoCoordinates>>>,
  Assert<Equal<ReturnType<typeof Public.Utilities.measureTask>, Root.TaskMeasurement>>,
];

export type EventContractExports = [
  Assert<Equal<Root.EventForName<"click.ns">, MouseEvent>>,
  Assert<Equal<Root.EventForName<"keydown">, KeyboardEvent>>,
  Assert<Equal<Root.EventForName<"unknown">, Event>>,
  Assert<Equal<Root.DirectEventHandler<"click">, Events.DirectEventHandler<"click">>>,
  Assert<Equal<Root.DelegatedEventHandler<"click">, Events.DelegatedEventHandler<"click">>>,
  Assert<Equal<Root.ListenerOptions, Events.ListenerOptions>>,
  Assert<Equal<Root.RemovalOptions, Events.RemovalOptions>>,
  Assert<Equal<Root.HandlerRegistration, Events.HandlerRegistration>>,
];

export type FormContractExports = [
  Assert<Equal<Root.FormField, Forms.FormField>>,
  Assert<Equal<Root.ValidatableField, Forms.ValidatableField>>,
  Assert<Equal<Root.FormFieldValue, Forms.FormFieldValue>>,
  Assert<Equal<Root.FormFieldInput, Forms.FormFieldInput>>,
  Assert<Equal<Root.FormValues, Forms.FormValues>>,
  Assert<Equal<Root.FormObject, Forms.FormObject>>,
  Assert<Equal<Root.FormSubmitter, Forms.FormSubmitter>>,
  Assert<Equal<Root.FieldWriteOptions, Forms.FieldWriteOptions>>,
  Assert<Equal<Root.FormValidationOptions, Forms.FormValidationOptions>>,
  Assert<Equal<Root.FormValidationError, Forms.FormValidationError>>,
  Assert<Equal<Root.FormValidationResult, Forms.FormValidationResult>>,
  Assert<Equal<Root.FormMethods, Forms.FormMethods>>,
  Assert<Equal<typeof Public.Forms, Forms.FormMethods>>,
];

export type ObserverContractExports = [
  Assert<Equal<Root.ObserverTargets, Observers.ObserverTargets>>,
  Assert<Equal<Root.ObserverCleanup, Observers.ObserverCleanup>>,
  Assert<Equal<Root.VisibilityCallback, Observers.VisibilityCallback>>,
  Assert<Equal<Root.ResizeCallback, Observers.ResizeCallback>>,
  Assert<Equal<Root.MutationCallback, Observers.MutationCallback>>,
  Assert<Equal<Root.VisibilityOptions, Observers.VisibilityOptions>>,
  Assert<Equal<Root.ResizeOptions, Observers.ResizeOptions>>,
  Assert<Equal<Root.MutationOptions, Observers.MutationOptions>>,
  Assert<Equal<Root.ObserverMethods, Observers.ObserverMethods>>,
  Assert<Equal<typeof Public.Observers, Root.ObserverMethods>>,
];
