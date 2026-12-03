
import 'dotenv/config'
import e from 'express';
import * as joi from 'joi'
interface EnvVars {
    PORT: number;
    HOST: string;
    NATS_SERVERS: string[];
    POSTGRES_USER: string;
    POSTGRES_PASSWORD: string;
    DB_NAME: string;
    POSTGRES_HOST: string;
}

const envsShema = joi.object({
    PORT: joi.number().required(),
    NATS_SERVERS: joi.array().items(joi.string()).required(),
    POSTGRES_USER: joi.string().required(),
    POSTGRES_PASSWORD: joi.string().required(),
    DB_NAME: joi.string().required(),
    HOST: joi.string().default('localhost'),
    POSTGRES_HOST: joi.string().required()
}).unknown(true);

const { error, value } = envsShema.validate({
    ...process.env,
    HOST: process.env.HOST || 'localhost',
    NATS_SERVERS: process.env.NATS_SERVERS?.split(',')
})




if (error) {
    throw new Error(`Config validation error :  ${error.message}`)
}
const envVars: EnvVars = value;

export const env = {
    host: envVars.HOST,
    port: envVars.PORT,
    natsServers: envVars.NATS_SERVERS,
    postgresUser: envVars.POSTGRES_USER,
    postgresPassword: envVars.POSTGRES_PASSWORD,
    dbName: envVars.DB_NAME,
    postgresHost: envVars.POSTGRES_HOST

}