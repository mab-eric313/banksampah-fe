import * as React from "react";

import { NavMain } from "@/components/navbar/nav-main";
import { NavUser } from "@/components/navbar/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  IconRecycle,
  IconBuildingWarehouse,
  IconTruckDelivery,
  IconUsers,
  IconUserPlus,
} from "@tabler/icons-react";
import { useAuth } from "@/hooks/useAuth";

const data = {
  navMain: [
    {
      title: "Jenis Sampah",
      url: "/jenis-sampah",
      icon: IconRecycle,
    },
    {
      title: "Bank Sampah",
      url: "/bank-sampah",
      icon: IconBuildingWarehouse,
    },
    {
      title: "Warga",
      url: "/warga",
      icon: IconUsers,
    },
    {
      title: "Pengepul",
      url: "/pengepul",
      icon: IconTruckDelivery,
    },
    {
      title: "Petugas",
      url: "/petugas",
      icon: IconUserPlus,
      adminOnly: true,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navItems = data.navMain.filter((item) => !item.adminOnly || isAdmin);
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Bank Sampah">
              <div className="flex items-center gap-3 cursor-default select-none">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <IconRecycle className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Bank Sampah</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Sistem Manajemen
                  </span>
                </div>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
