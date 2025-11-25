import {BambuConnect} from "./Connection";
import {CLOUD_ACCESS_TOKEN, CLOUD_USERNAME, REGION, SERIAL_NUMBER, WLED_IP} from "./conf";
import {WLEDClient} from "wled-client";


//for now all id's forced active while developing
const printer = new BambuConnect(SERIAL_NUMBER!, CLOUD_USERNAME!, CLOUD_ACCESS_TOKEN!, REGION)

printer.connect()


async function init() {
    const wled = new WLEDClient(WLED_IP!)
    await wled.init()

    console.log(wled.info.version)
}
init().catch(console.error)