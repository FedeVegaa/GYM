import { add, bendJoint, BODY, v } from "./rig.js";
import { arm, body, cycle, stages, standing, study } from "./expansion-common.js";

const rod = (id, a, b, radius = .018) => ({ id, a, b, radius });
const pad = (id, center, axis, length, width, thickness = .045) => ({ id, center, axis, length, width, thickness });
const legs = (pose, phase, travel = .14) => {
    for (const [side, sign] of [["left", -1], ["right", 1]]) {
        const t = phase * Math.PI * 2 + (sign > 0 ? Math.PI : 0);
        const ankle = v(sign * .17, .09 + Math.max(0, Math.sin(t)) * travel, Math.cos(t) * travel);
        const hip = pose.joints[`${side}Hip`];
        pose.joints[`${side}Ankle`] = ankle;
        pose.joints[`${side}Knee`] = bendJoint(hip, ankle, BODY.thigh, BODY.shin, v(sign * .2, 0, 1));
    }
    return pose;
};
const jogArms = (pose, phase, reach = .25) => {
    for (const [side, sign] of [["left", -1], ["right", 1]]) {
        const t = phase * Math.PI * 2 + (sign > 0 ? Math.PI : 0), shoulder = pose.joints[`${side}Shoulder`];
        arm(pose.joints, side, add(shoulder, v(sign * .12, -.28, Math.cos(t) * reach)), v(sign * .25, 0, .2));
    }
    return pose;
};
const treadmillPose = phase => {
    const pose = jogArms(legs({ joints: standing(.93, .08, 0) }, phase, .13), phase);
    pose.apparatus = { pads: [pad("running-deck", v(0, .08, -.06), v(0, 0, 1), 1.22, .72, .055)], rods: [
        rod("treadmill-left", v(-.42, .07, -.52), v(-.42, .07, .48)), rod("treadmill-right", v(.42, .07, -.52), v(.42, .07, .48)),
        rod("console-left", v(-.38, .1, -.48), v(-.38, 1.04, -.48)), rod("console-right", v(.38, .1, -.48), v(.38, 1.04, -.48)),
        rod("console-top", v(-.38, 1.04, -.48), v(.38, 1.04, -.48)), rod("console-face", v(-.3, .92, -.48), v(.3, .92, -.48)),
    ] };
    pose.groundContacts = [v(-.48, 0, -.52), v(.48, 0, -.52), v(-.48, 0, .48), v(.48, 0, .48)];
    pose.camera = { yaw: 50, pitch: 10, viewBox: "-20 35 400 335" };
    return pose;
};
const stairPose = phase => {
    const pose = jogArms(legs({ joints: standing(.93, .03, 0) }, phase, .10), phase, .16);
    const steps = [-.42, -.18, .06, .30].map((z, i) => pad(`step-${i}`, v(0, .12 + i * .12, z), v(0, 0, 1), .28, .62, .045));
    pose.apparatus = { pads: steps, rods: [rod("stair-frame-left", v(-.39, .08, -.46), v(-.39, .88, .40)), rod("stair-frame-right", v(.39, .08, -.46), v(.39, .88, .40)), rod("stair-handle-left", v(-.39, .88, .40), v(-.3, 1.12, -.18)), rod("stair-handle-right", v(.39, .88, .40), v(.3, 1.12, -.18)), rod("stair-top", v(-.3, 1.12, -.18), v(.3, 1.12, -.18))] };
    pose.groundContacts = [v(-.42, 0, -.48), v(.42, 0, -.48), v(-.42, 0, .42), v(.42, 0, .42)];
    pose.camera = { yaw: 52, pitch: 9, viewBox: "-20 30 400 340" };
    return pose;
};
const ellipticalPose = phase => {
    const pose = jogArms(legs({ joints: standing(.93, .02, 0) }, phase, .12), phase, .34);
    pose.apparatus = { pads: [pad("elliptical-left-pedal", v(-.18, .13 + Math.sin(phase * Math.PI * 2) * .06, .12), v(0, 0, 1), .37, .18), pad("elliptical-right-pedal", v(.18, .13 - Math.sin(phase * Math.PI * 2) * .06, -.12), v(0, 0, 1), .37, .18)], rods: [
        rod("elliptical-base", v(-.46, .07, -.48), v(.46, .07, .48)), rod("elliptical-upright", v(0, .08, -.40), v(0, 1.05, -.40)), rod("elliptical-console", v(-.28, 1.05, -.40), v(.28, 1.05, -.40)),
        rod("elliptical-left-arm", v(-.26, .2, .22), v(-.25, .91, -.25)), rod("elliptical-right-arm", v(.26, .2, .22), v(.25, .91, -.25)),
        rod("elliptical-left-handle", v(-.25, .91, -.25), v(-.25, 1.25, -.20)), rod("elliptical-right-handle", v(.25, .91, -.25), v(.25, 1.25, -.20)),
    ] };
    pose.camera = { yaw: 49, pitch: 10, viewBox: "-20 30 400 340" };
    return pose;
};
const bikePose = phase => {
    const t = phase * Math.PI * 2, hips = v(0, .57, .12), up = v(0, Math.cos(.14), Math.sin(.14));
    const ankles = [-1, 1].map(sign => v(sign * .16, .11 + Math.sin(t + (sign > 0 ? Math.PI : 0)) * .12, .42 + Math.cos(t + (sign > 0 ? Math.PI : 0)) * .16));
    const pose = { joints: body(hips, up, ankles), shorts: { hipFlexion: true }, apparatus: { pads: [pad("bike-seat", v(0, .64, -.02), v(0, 0, 1), .34, .27), pad("bike-pedal-left", ankles[0], v(0, 0, 1), .20, .10), pad("bike-pedal-right", ankles[1], v(0, 0, 1), .20, .10)], rods: [
        rod("bike-base", v(-.42, .07, -.35), v(.42, .07, -.35)), rod("bike-front-foot", v(-.36, .07, .52), v(.36, .07, .52)), rod("bike-flywheel", v(0, .12, .52), v(0, .62, .52)), rod("bike-crank", v(0, .34, .38), v(0, .34, .66)),
        rod("bike-seat-post", v(0, .34, -.03), v(0, .65, -.03)), rod("bike-frame-a", v(0, .34, .38), v(0, .65, -.03)), rod("bike-frame-b", v(0, .34, .38), v(0, .69, .53)), rod("bike-handle-post", v(0, .69, .53), v(0, 1.0, .53)), rod("bike-handle", v(-.22, 1.0, .53), v(.22, 1.0, .53)),
    ] }, camera: { yaw: 52, pitch: 10, viewBox: "-25 45 410 310" } };
    for (const [side, sign] of [["left", -1], ["right", 1]]) arm(pose.joints, side, v(sign * .19, .78, .48), v(sign * .2, 0, .2));
    for (const [side, sign] of [["left", -1], ["right", 1]]) pose.joints[`${side}Knee`] = bendJoint(pose.joints[`${side}Hip`], pose.joints[`${side}Ankle`], BODY.thigh, BODY.shin, v(sign * .2, 0, 1));
    pose.groundContacts = [v(-.4, 0, -.35), v(.4, 0, -.35), v(-.4, 0, .52), v(.4, 0, .52)];
    return pose;
};
const rowPose = phase => {
    const a = cycle(phase), hips = v(0, .55 + .05 * a, .14 + .17 * a), up = v(0, Math.cos(.08 + .24 * a), Math.sin(.08 + .24 * a));
    const ankles = [v(-.16, .12, .55), v(.16, .12, .55)], pose = { joints: body(hips, up, ankles), shorts: { hipFlexion: true }, apparatus: { pads: [pad("rower-seat", v(0, .54 + .05 * a, .12 + .17 * a), v(0, 0, 1), .25, .28), pad("rower-foot-left", v(-.16, .13, .55), v(0, 0, 1), .26, .18), pad("rower-foot-right", v(.16, .13, .55), v(0, 0, 1), .26, .18)], rods: [rod("rower-rail", v(0, .20, -.48), v(0, .20, .78)), rod("rower-leg-left", v(-.32, .07, -.48), v(.32, .07, -.48)), rod("rower-leg-right", v(-.32, .07, .78), v(.32, .07, .78)), rod("rower-monitor", v(0, .22, -.48), v(0, .72, -.48)), rod("rower-handle", v(-.20, .72, -.42 + .22 * a), v(.20, .72, -.42 + .22 * a))] }, camera: { yaw: 58, pitch: 10, viewBox: "-25 80 410 270" } };
    for (const [side, sign] of [["left", -1], ["right", 1]]) {
        pose.joints[`${side}Knee`] = bendJoint(pose.joints[`${side}Hip`], pose.joints[`${side}Ankle`], BODY.thigh, BODY.shin, v(sign * .2, 0, 1));
    }
    pose.groundContacts = [v(-.34, 0, -.48), v(.34, 0, -.48), v(-.34, 0, .78), v(.34, 0, .78)];
    return pose;
};
const runStages = stages("Listo", "Impulso", "Aterrizaje");
export const treadmillRunStudy = study("treadmill-run", "Treadmill Running", "Cinta de correr", "Corre sobre la banda con el tronco estable y una zancada cómoda", treadmillPose, runStages, 1500);
export const stairClimberStudy = study("stair-climber", "Stair Climber", "Escaladora", "Alterna los apoyos al subir; usa las barras solo para mantener el equilibrio", stairPose, stages("Apoyo", "Subida", "Cambio de pierna"), 1700);
export const ellipticalStudy = study("elliptical-machine", "Elliptical Trainer", "Elíptica", "Mantén los pies en los pedales y acompaña el movimiento con brazos y piernas", ellipticalPose, stages("Extensión", "Avance", "Cambio"), 1900);
export const stationaryBikeStudy = study("stationary-bike", "Stationary Bike", "Bicicleta estática", "Pedalea con el asiento ajustado y hombros relajados", bikePose, stages("Pedal arriba", "Empuje", "Pedal abajo"), 1500);
export const rowingMachineStudy = study("rowing-machine", "Rowing Machine", "Remo", "Empuja primero con las piernas, inclina el torso y lleva el agarre al cuerpo", rowPose, stages("Recuperación", "Tirón", "Llegada"), 1900);
export const outdoorRunStudy = study("outdoor-running", "Outdoor Running", "Carrera al aire libre", "Corre con una zancada cómoda y aumenta el ritmo de forma progresiva", (phase) => {
    const pose = jogArms(legs({ joints: standing(.93, .08, 0) }, phase, .13), phase);
    pose.groundContacts = [v(-.24, 0, -.1), v(.24, 0, -.1)];
    pose.camera = { yaw: 52, pitch: 10, viewBox: "20 25 340 330" };
    return pose;
}, runStages, 1500);
export const cardioStudies = [treadmillRunStudy, stairClimberStudy, ellipticalStudy, stationaryBikeStudy, rowingMachineStudy, outdoorRunStudy];
