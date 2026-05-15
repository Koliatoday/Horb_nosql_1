use("spotify");


// 1. Popular artists
popular_artists = db.tracks.aggregate([
    { $unwind: "$artists" },

    {
        $group: {
            _id: "$artists",
            track_count: { $sum: 1 },
            avg_popularity: { $avg: "$popularity" }
        }
    },

    {
        $match: {
            track_count: { $gte: 5 }
        }
    },

    {
        $project: {
            _id: 0,
            artist: "$_id",
            avg_popularity: { $round: ["$avg_popularity", 1] }
        }
    },

    { $sort: { avg_popularity: -1 } },
    { $limit: 10 }
]);

print("\n\n============== Popular artists ==============");
printjson(popular_artists);


// 2. Sort tracks by a mood
tracks_mood = db.tracks.aggregate([
    {
        $addFields: {
            mood: {
                $switch: {
                    branches: [
                        {
                            case: {
                                $and: [
                                    { $gte: ["$audio_features.valence", 0.5] },
                                    { $gte: ["$audio_features.energy", 0.5] }
                                ]
                            },
                            then: "happy"
                        },
                        {
                            case: {
                                $and: [
                                    { $lt: ["$audio_features.valence", 0.5] },
                                    { $gte: ["$audio_features.energy", 0.5] }
                                ]
                            },
                            then: "angry"
                        },
                        {
                            case: {
                                $and: [
                                    { $gte: ["$audio_features.valence", 0.5] },
                                    { $lt: ["$audio_features.energy", 0.5] }
                                ]
                            },
                            then: "calm"
                        }
                    ],
                    default: "sad"
                }
            }
        }
    },

    {
        $group: {
            _id: "$mood",
            track_count: { $sum: 1 }
        }
    },

    {
        $project: {
            _id: 0,
            mood: "$_id",
            track_count: 1
        }
    },

    { $sort: { track_count: -1 } }
]);

print("\n\n============== Tracks mood ==============");
printjson(tracks_mood);


// 2. Dance tracks
dance_tracks = db.tracks.aggregate([
    {
        $group: {
            _id: "$track_genre",
            track_count: { $sum: 1 },
            avg_danceability: { $avg: "$audio_features.danceability" },
            avg_energy: { $avg: "$audio_features.energy" },
            avg_valence: { $avg: "$audio_features.valence" }
        }
    },

    {
        $match: {
            track_count: { $gte: 100 }
        }
    },

    {
        $project: {
            _id: 0,
            genre: "$_id",
            track_count: 1,
            avg_danceability: { $round: ["$avg_danceability", 3] },
            avg_energy: { $round: ["$avg_energy", 3] },
            avg_valence: { $round: ["$avg_valence", 3] }
        }
    },

    // Сортуємо по танцювальності як головному критерію
    { $sort: { avg_danceability: -1 } }
]);

print("\n\n============== Dance tracks ==============");
printjson(dance_tracks);
