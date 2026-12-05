import type { Component, VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5TitleLevel } from './ui5Title'

export interface Ui5ShellHomeIcon {
  'phone'?: string
  'phone@2'?: string
  'tablet'?: string
  'tablet@2'?: string
  'precomposed'?: boolean
  'favicon'?: string
}

export interface Ui5ShellProps {
  id?: string
  title?: string | null
  logo?: string | null
  showLogout?: boolean
  headerRightText?: string | null
  appWidthLimited?: boolean
  backgroundColor?: string | null
  backgroundImage?: string | null
  backgroundRepeat?: boolean
  backgroundOpacity?: number
  homeIcon?: Ui5ShellHomeIcon | null
  titleLevel?: Ui5TitleLevel
  visible?: boolean
  tooltip?: string | null
  app?: Component | null
}

export interface Ui5ShellLogoutEvent {
  type: 'logout'
  target: Ui5ShellPublicApi
  parameters: Readonly<Record<string, never>>
  getId: () => 'logout'
  getSource: () => Ui5ShellPublicApi
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5ShellProperty = Exclude<keyof Ui5ShellProps, 'id' | 'app'>

export interface Ui5ShellPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: Ui5ShellProperty) => string | boolean | number | Ui5ShellHomeIcon | null
  setProperty: (name: Ui5ShellProperty, value: string | boolean | number | Ui5ShellHomeIcon | null) => Ui5ShellPublicApi
  getTitle: () => string
  setTitle: (value: string | null) => Ui5ShellPublicApi
  getLogo: () => string
  setLogo: (value: string | null) => Ui5ShellPublicApi
  getShowLogout: () => boolean
  setShowLogout: (value: boolean) => Ui5ShellPublicApi
  getHeaderRightText: () => string
  setHeaderRightText: (value: string | null) => Ui5ShellPublicApi
  getAppWidthLimited: () => boolean
  setAppWidthLimited: (value: boolean) => Ui5ShellPublicApi
  getBackgroundColor: () => string
  setBackgroundColor: (value: string | null) => Ui5ShellPublicApi
  getBackgroundImage: () => string
  setBackgroundImage: (value: string | null) => Ui5ShellPublicApi
  getBackgroundRepeat: () => boolean
  setBackgroundRepeat: (value: boolean) => Ui5ShellPublicApi
  getBackgroundOpacity: () => number
  setBackgroundOpacity: (value: number) => Ui5ShellPublicApi
  getHomeIcon: () => Ui5ShellHomeIcon | null
  setHomeIcon: (value: Ui5ShellHomeIcon | null) => Ui5ShellPublicApi
  getTitleLevel: () => Ui5TitleLevel
  setTitleLevel: (value: Ui5TitleLevel) => Ui5ShellPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ShellPublicApi
  getApp: () => Component | readonly VNodeChild[] | null
  setApp: (value: Component | null) => Ui5ShellPublicApi
  fireLogout: () => Ui5ShellPublicApi
  focus: () => Ui5ShellPublicApi
}
