"use client";

import * as React from "react";

import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";

import { cn } from "@/lib/utils";

const DrawerContext = React.createContext(null);

function useDrawer() {
  const context = React.useContext(DrawerContext);

  if (!context) {
    throw new Error("useDrawer must be used within a Drawer.");
  }

  return context;
}

function Drawer({
  modal = true,
  showSwipeHandle = true,
  snapPoints,
  swipeDirection = "down",
  ...props
}) {
  const hasSnapPoints =
    snapPoints != null && snapPoints.length > 0;

  const contextValue = React.useMemo(
    () => ({
      hasSnapPoints,
      modal,
      showSwipeHandle,
      swipeDirection,
    }),
    [hasSnapPoints, modal, showSwipeHandle, swipeDirection]
  );

  return (
    <DrawerContext.Provider value={contextValue}>
      <DrawerPrimitive.Root
        data-slot="drawer"
        modal={modal}
        snapPoints={snapPoints}
        swipeDirection={swipeDirection}
        {...props}
      />
    </DrawerContext.Provider>
  );
}

function DrawerTrigger({ children, ...props }) {
  return (
    <DrawerPrimitive.Trigger
      data-slot="drawer-trigger"
      nativeButton={false}
      render={children}
      {...props}
    />
  );
}

function DrawerPortal({ ...props }) {
  return (
    <DrawerPrimitive.Portal
      data-slot="drawer-portal"
      {...props}
    />
  );
}

function DrawerOverlay({ className, ...props }) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="drawer-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/80",
        className
      )}
      {...props}
    />
  );
}

function DrawerSwipeHandle({ className, ...props }) {
  return (
    <div
      data-slot="drawer-swipe-handle"
      aria-hidden="true"
      className={cn(
        "mx-auto mt-4 h-2 w-[100px] shrink-0 rounded-full bg-gray-200",
        className
      )}
      {...props}
    />
  );
}

function DrawerContent({
  className,
  children,
  ...props
}) {
  const {
    hasSnapPoints,
    modal,
    showSwipeHandle,
    swipeDirection,
  } = useDrawer();

  const swipeAxis =
    swipeDirection === "down" || swipeDirection === "up"
      ? "y"
      : "x";

  return (
    <DrawerPortal>
      {modal === true && <DrawerOverlay />}

      <DrawerPrimitive.Viewport
        data-slot="drawer-viewport"
        data-modal={modal}
        className="fixed inset-0 z-50 pointer-events-none"
      >
        <DrawerPrimitive.Popup
          data-slot="drawer-popup"
          data-swipe-axis={swipeAxis}
          data-snap-points={
            hasSnapPoints ? "" : undefined
          }
          className={cn(
            "fixed inset-x-6 bottom-6 z-50 flex h-auto max-h-[90vh] flex-col rounded-lg border bg-white text-black pointer-events-auto",
            className
          )}
          {...props}
        >
          {showSwipeHandle && <DrawerSwipeHandle />}

          <DrawerPrimitive.Content
            data-slot="drawer-content"
            className="flex min-h-0 flex-1 flex-col overflow-auto"
          >
            {children}
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        "grid gap-1.5 p-4 pb-2 text-center sm:text-left",
        className
      )}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn(
        "mt-auto flex flex-col gap-2 p-4",
        className
      )}
      {...props}
    />
  );
}

function DrawerTitle({ className, ...props }) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn(
        "text-lg font-semibold leading-none tracking-tight",
        className
      )}
      {...props}
    />
  );
}

function DrawerClose({ children, ...props }) {
  return (
    <DrawerPrimitive.Close
      data-slot="drawer-close"
      nativeButton={true}
      {...props}
    >
      {children}
    </DrawerPrimitive.Close>
  );
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerSwipeHandle,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
};