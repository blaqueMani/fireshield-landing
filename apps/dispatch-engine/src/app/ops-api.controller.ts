import { Controller, Get, Query } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

const MOCK_ALERTS = [
  {
    id: 'alert-mock-1',
    source: 'NASA_FIRMS',
    lat: -34.0397,
    lng: 18.4097,
    confidencePct: 87,
    frp: 12.4,
    acqDatetime: new Date(Date.now() - 300_000).toISOString(),
    status: 'DISPATCHED',
    createdAt: new Date(Date.now() - 300_000).toISOString(),
  },
  {
    id: 'alert-mock-2',
    source: 'SAWS',
    lat: -34.0897,
    lng: 18.3597,
    confidencePct: 72,
    frp: 5.2,
    acqDatetime: new Date(Date.now() - 1_200_000).toISOString(),
    status: 'MATCHED',
    createdAt: new Date(Date.now() - 1_200_000).toISOString(),
  },
  {
    id: 'alert-mock-3',
    source: 'NASA_FIRMS',
    lat: -34.1167,
    lng: 18.4897,
    confidencePct: 45,
    frp: 2.1,
    acqDatetime: new Date(Date.now() - 3_600_000).toISOString(),
    status: 'FALSE_POSITIVE',
    createdAt: new Date(Date.now() - 3_600_000).toISOString(),
  },
];

const MOCK_PROPERTIES = [
  {
    id: 'prop-1',
    address: '12 Wynberg Hill, Wynberg',
    lat: -34.0167,
    lng: 18.4297,
    priorityTier: 'CRITICAL',
    roofType: 'THATCH',
    client: { name: 'Hollard Insurance' },
  },
  {
    id: 'prop-2',
    address: '45 Kalk Bay Rd, Kalk Bay',
    lat: -34.1267,
    lng: 18.4397,
    priorityTier: 'HIGH',
    roofType: 'TIMBER',
    client: { name: 'Old Mutual' },
  },
  {
    id: 'prop-3',
    address: '7 Constantia Valley Rd',
    lat: -34.0567,
    lng: 18.3897,
    priorityTier: 'HIGH',
    roofType: 'THATCH',
    client: { name: 'Discovery Insure' },
  },
  {
    id: 'prop-4',
    address: '23 Hout Bay Main Rd',
    lat: -34.0397,
    lng: 18.3597,
    priorityTier: 'STANDARD',
    roofType: 'TILE',
    client: { name: 'Santam' },
  },
  {
    id: 'prop-5',
    address: '88 Tokai Rd, Tokai',
    lat: -34.0697,
    lng: 18.4697,
    priorityTier: 'STANDARD',
    roofType: 'CONCRETE',
    client: { name: 'Santam' },
  },
];

const MOCK_DISPATCH_ORDERS = [
  {
    id: 'order-mock-1',
    status: 'EN_ROUTE',
    createdAt: new Date(Date.now() - 180_000).toISOString(),
    crewId: 'crew-1',
    propertyAlert: {
      property: {
        address: '12 Wynberg Hill, Wynberg',
        lat: -34.0167,
        lng: 18.4297,
        priorityTier: 'CRITICAL',
      },
      alert: { lat: -34.0397, lng: 18.4097, source: 'NASA_FIRMS', confidencePct: 87 },
    },
  },
  {
    id: 'order-mock-2',
    status: 'PENDING',
    createdAt: new Date(Date.now() - 900_000).toISOString(),
    crewId: 'crew-2',
    propertyAlert: {
      property: {
        address: '45 Kalk Bay Rd, Kalk Bay',
        lat: -34.1267,
        lng: 18.4397,
        priorityTier: 'HIGH',
      },
      alert: { lat: -34.0897, lng: 18.3597, source: 'SAWS', confidencePct: 72 },
    },
  },
  {
    id: 'order-mock-3',
    status: 'COMPLETE',
    createdAt: new Date(Date.now() - 7_200_000).toISOString(),
    crewId: 'crew-1',
    propertyAlert: {
      property: {
        address: '7 Constantia Valley Rd',
        lat: -34.0567,
        lng: 18.3897,
        priorityTier: 'HIGH',
      },
      alert: { lat: -34.0567, lng: 18.3897, source: 'NASA_FIRMS', confidencePct: 91 },
    },
  },
];

@Controller('api')
export class OpsApiController {
  private readonly prisma = new PrismaClient();

  @Get('alerts')
  async getAlerts(@Query('limit') limit = '20') {
    const take = Math.min(Number(limit) || 20, 100);
    try {
      const alerts = await this.prisma.fireAlert.findMany({
        where: { status: { not: 'RESOLVED' } },
        orderBy: { createdAt: 'desc' },
        take,
        select: {
          id: true,
          source: true,
          lat: true,
          lng: true,
          confidencePct: true,
          frp: true,
          acqDatetime: true,
          status: true,
          createdAt: true,
        },
      });
      if (alerts.length > 0) return { alerts };
    } catch {
      // DB not ready — fall through to mock
    }
    return { alerts: MOCK_ALERTS.slice(0, take) };
  }

  @Get('properties')
  async getProperties(@Query('limit') limit = '200') {
    const take = Math.min(Number(limit) || 200, 500);
    try {
      const properties = await this.prisma.property.findMany({
        where: { active: true },
        orderBy: { priorityTier: 'asc' },
        take,
        select: {
          id: true,
          address: true,
          lat: true,
          lng: true,
          priorityTier: true,
          roofType: true,
          client: { select: { name: true } },
        },
      });
      if (properties.length > 0) return { properties };
    } catch {
      // DB not ready — fall through to mock
    }
    return { properties: MOCK_PROPERTIES.slice(0, take) };
  }

  @Get('dispatch-orders')
  async getDispatchOrders(@Query('limit') limit = '20') {
    const take = Math.min(Number(limit) || 20, 50);
    try {
      const orders = await this.prisma.dispatchOrder.findMany({
        orderBy: { createdAt: 'desc' },
        take,
        include: {
          propertyAlert: {
            include: {
              property: {
                select: { address: true, lat: true, lng: true, priorityTier: true },
              },
              alert: {
                select: { lat: true, lng: true, source: true, confidencePct: true },
              },
            },
          },
        },
      });
      if (orders.length > 0) return { orders };
    } catch {
      // DB not ready — fall through to mock
    }
    return { orders: MOCK_DISPATCH_ORDERS.slice(0, take) };
  }
}
