interface BambuData{
    print?:{
        nozzle_temper: number;
        bed_temper: number;
        mc_precent: number;
        mc_remaining_time: number;
        gcode_state: string;
        spd_lvl: number;
        task_name: string;
    }
}