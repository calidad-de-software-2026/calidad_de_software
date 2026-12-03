
import 'dotenv/config'
import * as joi from 'joi'
interface EnvVars{
    PORT:number;
    // PRODUCTS_MICROSERVICE_HOST:string;
    // PRODUCTS_MICROSERVICE_PORT:number;
 
    NATS_SERVERS:string[];
    UPLOAD_PATH:string;
    PRIVATE_UPLOAD_PATH:string;
}

const envsShema = joi.object({
    PORT: joi.number().required(), 
    NATS_SERVERS:joi.array().items(joi.string()).required(),
    UPLOAD_PATH: joi.string().default('uploads'),
    PRIVATE_UPLOAD_PATH: joi.string().default('private/uploads')
}).unknown(true);

const {error,value} = envsShema.validate({
    ...process.env,
    NATS_SERVERS :process.env.NATS_SERVERS?.split(',')  
}  )


 

if (error) {
    throw new Error(`Config validation error :  ${error.message}`)
}
const envVars:EnvVars = value;

export const env ={
    port:envVars.PORT,
    natsServers:envVars.NATS_SERVERS,
    uploadPath:envVars.UPLOAD_PATH,
    privateUploadPath:envVars.PRIVATE_UPLOAD_PATH
}