import { Module } from "@nestjs/common";
import { ClientsModule, Transport } from "@nestjs/microservices";
 
import { env} from "src/config";
import { NATS_SERVICE } from "src/config/services";
@Module({
  imports: [
    ClientsModule.register([
      {
        name: NATS_SERVICE  ,
        transport: Transport.NATS,
        options: {
          servers: env.natsServers,
        },
      },
    ]),
  ],
  exports: [
    ClientsModule.register([
      {
        name: NATS_SERVICE,
        transport: Transport.NATS,
        options: {
          servers: env.natsServers,
        },
      },
    ]),
  ],
})
export class NatsModule {}